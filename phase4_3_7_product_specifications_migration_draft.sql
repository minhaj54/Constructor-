-- ============================================================================
-- CONSTRUCTOR - Phase 4.3.7 Dynamic Product Specifications
-- SEPARATE MIGRATION SQL DRAFT - FOR REVIEW ONLY
-- ============================================================================
-- STATUS: DRAFT. DO NOT EXECUTE until reviewed and explicitly approved.
-- TARGET: MySQL 8.0.x, database `construction_marketplace`.
-- SCOPE : specification_definitions + product_specifications ONLY.
--
-- RELATIONSHIP TO OTHER DRAFTS:
--   This is a SEPARATE design from the attribute tables in
--   phase3_step6_filter_schema_draft.sql (attribute_definitions /
--   attribute_values / product_attribute_values). Table names differ on
--   purpose so the two can coexist; do NOT run both unless reviewed together.
--
-- DESIGN:
--   * specification_definitions: category-scoped specification fields
--     (label, unit, value type, required flag, order).
--   * product_specifications: one row per product + specification key, with a
--     denormalised label/unit so customer APIs need no extra join, plus an
--     optional FK to the definition for predefined fields.
--
-- SAFETY:
--   * PROPOSAL only. Nothing here has been executed.
--   * No existing row is modified or deleted.
--   * product_specifications.product_id uses ON DELETE CASCADE (child rows of a
--     deleted product); specification_id uses ON DELETE SET NULL so deleting a
--     definition never deletes product data.
-- ============================================================================


/* ==========================================================================
   0. READ-ONLY PREFLIGHT  (SELECTs only)
   ========================================================================== */

-- 0.1 Target and version
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

-- 0.2 Object presence. Expected: specification_* ABSENT; products/categories PRESENT.
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'categories', 'specification_definitions', 'product_specifications')
ORDER BY TABLE_NAME;

-- 0.3 FK type/signedness check for products.id and categories.id.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'products' AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'categories' AND COLUMN_NAME = 'id')
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

-- 0.4 Baseline: categories (resolve category_id here; do not invent IDs).
SELECT id, name, slug, status FROM categories ORDER BY id;

-- 0.5 Baseline row counts.
SELECT 'products' AS table_name, COUNT(*) AS row_count FROM products
UNION ALL SELECT 'categories', COUNT(*) FROM categories;


/* ==========================================================================
   1. MIGRATION DDL  (PROPOSAL - execute only after approval + backup)
   ========================================================================== */

-- 1.1 Category-scoped specification definitions.
CREATE TABLE specification_definitions (
  id            INT NOT NULL AUTO_INCREMENT,
  category_id   INT NOT NULL,
  spec_key      VARCHAR(64) NOT NULL,
  label         VARCHAR(100) NOT NULL,
  unit          VARCHAR(32) NULL,
  value_type    ENUM('text', 'number') NOT NULL DEFAULT 'text',
  is_required   TINYINT(1) NOT NULL DEFAULT 0,
  sort_order    INT NOT NULL DEFAULT 0,
  status        ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_specification_definitions_category_key (category_id, spec_key),
  KEY ix_specification_definitions_category_status_order
    (category_id, status, sort_order),
  CONSTRAINT fk_specification_definitions_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

-- 1.2 Product-specific specification values.
CREATE TABLE product_specifications (
  id                INT NOT NULL AUTO_INCREMENT,
  product_id        INT NOT NULL,
  specification_id  INT NULL,
  spec_key          VARCHAR(64) NOT NULL,
  label             VARCHAR(100) NOT NULL,
  value             VARCHAR(500) NOT NULL,
  unit              VARCHAR(32) NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_product_specifications_product_key (product_id, spec_key),
  KEY ix_product_specifications_product (product_id),
  KEY ix_product_specifications_definition (specification_id),
  CONSTRAINT fk_product_specifications_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_product_specifications_definition
    FOREIGN KEY (specification_id) REFERENCES specification_definitions (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


/* ==========================================================================
   2. POST-MIGRATION VALIDATION  (read-only)
   ========================================================================== */

-- 2.1 Tables/columns exist with the expected types.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('specification_definitions', 'product_specifications')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- 2.2 Foreign keys and delete rules.
SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME, DELETE_RULE, UPDATE_RULE
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('specification_definitions', 'product_specifications')
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- 2.3 New tables start empty; existing tables unchanged.
SELECT 'specification_definitions' AS table_name, COUNT(*) AS row_count FROM specification_definitions
UNION ALL SELECT 'product_specifications', COUNT(*) FROM product_specifications
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'categories', COUNT(*) FROM categories;

-- 2.4 No orphan product_specifications rows (FKs enforce this, verify anyway).
SELECT ps.id
FROM product_specifications ps
LEFT JOIN products p ON p.id = ps.product_id
WHERE p.id IS NULL
ORDER BY ps.id;


/* ==========================================================================
   3. SEEDING (OPTIONAL, SEPARATE STEP - NOT PART OF THIS DDL)
   specification_definitions are intentionally NOT seeded here. Seed them from
   server/productSpecifications.js (the reviewed 10-category definitions) using
   the live categories rows, e.g. resolve category_id by category slug/name.
   Until seeded, the API serves built-in definitions so the seller form works;
   persistence requires this migration plus seeding.
   ========================================================================== */


/* ==========================================================================
   4. NON-TRANSACTIONAL DDL RISK
   - MySQL commits each CREATE TABLE immediately; no all-or-nothing wrapper.
   - Run one statement at a time and record success.
   - If a statement fails, STOP and inspect information_schema.
   ========================================================================== */


/* ==========================================================================
   5. SAFE ROLLBACK  (manual, gated)
   Export any populated product_specifications BEFORE dropping tables.
   ========================================================================== */

-- 5.1 Export first (outside the project/OneDrive):
--   SELECT * FROM product_specifications;
--   SELECT * FROM specification_definitions;

-- 5.2 Reverse DDL (one statement at a time, after confirming object names):
-- DROP TABLE product_specifications;
-- DROP TABLE specification_definitions;

-- 5.3 Re-run section 0 baseline and confirm counts/IDs match.
-- ============================================================================