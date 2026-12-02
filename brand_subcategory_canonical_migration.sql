-- ============================================================================
-- CONSTRUCTOR - Brand & Subcategory Support
-- CANONICAL MIGRATION SQL DRAFT - FOR REVIEW ONLY
-- ============================================================================
-- STATUS: DRAFT. DO NOT EXECUTE until reviewed and explicitly approved.
-- TARGET: MySQL 8.0.x, database `construction_marketplace`.
-- SCOPE : brands, subcategories, products.brand_id, products.subcategory_id,
--         indexes, foreign keys, validation, rollback. NO seed/DML data.
--
-- THIS FILE SUPERSEDES, FOR BRAND + SUBCATEGORY ONLY:
--   * brand_subcategory_migration_draft.sql        (kept as-is, not modified)
--   * phase3_step6_filter_schema_draft.sql          (kept as-is, not modified)
-- Do NOT run this file together with either draft. Pick ONE canonical design.
-- Attribute tables and effective_price from the Phase 3 draft are intentionally
-- OUT OF SCOPE here; use that draft if those features are also required.
--
-- ----------------------------------------------------------------------------
-- CANONICAL DECISIONS (difference resolution)
-- ----------------------------------------------------------------------------
-- D1. Duplicate CREATE TABLE brands/subcategories across the two drafts:
--     exactly ONE definition of each table is kept below.
-- D2. brands columns - merged superset of both drafts:
--       Draft A had logo_url but no normalized_name.
--       Draft B had normalized_name but no logo_url.
--       Canonical keeps BOTH: logo_url (required field) and normalized_name
--       (explicit duplicate-detection key, backend-maintained).
-- D3. Duplicate prevention:
--       UNIQUE(normalized_name) + UNIQUE(slug) + case/accent-insensitive
--       collation (utf8mb4_0900_ai_ci). Backend must TRIM and collapse repeated
--       whitespace and Unicode-normalize before writing normalized_name.
-- D4. subcategories - identical core in both drafts; one definition kept, with
--       UNIQUE(id, category_id) so a composite FK can enforce category match.
-- D5. products relationship - nullable brand_id and subcategory_id only.
--       Subcategory uses the COMPOSITE FK
--         (subcategory_id, category_id) -> subcategories(id, category_id)
--       so a product's subcategory is guaranteed to belong to its own category.
--       This requires products.category_id to be NOT NULL (verified in preflight).
--       A simple single-column FK fallback is documented in section 5.
-- D6. No existing product rows are updated or deleted. New columns are NULL.
--
-- ----------------------------------------------------------------------------
-- SAFETY CONTRACT
-- ----------------------------------------------------------------------------
--   * All DDL is a PROPOSAL. Nothing here has been executed.
--   * No DB connection is made by the author of this file.
--   * Preflight is read-only. Take a verified backup before section 4.
--   * DDL is NOT transactional in MySQL; see section 7 for risk handling.
-- ============================================================================


/* ==========================================================================
   1. READ-ONLY PREFLIGHT  (SELECTs only)
   Run first; save output as the migration baseline.
   ========================================================================== */

-- 1.1 Target and version
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

-- 1.2 Object presence. Expected before migration:
--     categories/products/sellers PRESENT; brands/subcategories ABSENT.
--     If brands or subcategories already exist, STOP: a prior run may be partial.
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('categories', 'products', 'sellers', 'inventory',
                     'brands', 'subcategories')
ORDER BY TABLE_NAME;

-- 1.3 STOP if products already has the new columns (partial prior migration).
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME IN ('id', 'category_id', 'seller_id',
                      'brand_id', 'subcategory_id')
ORDER BY ORDINAL_POSITION;

-- 1.4 FK type + signedness check (all must be signed INT, category_id NOT NULL).
--     This is the compatibility gate for every new foreign key.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'categories'    AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'products'      AND COLUMN_NAME IN ('id', 'category_id'))
    OR (TABLE_NAME = 'subcategories' AND COLUMN_NAME IN ('id', 'category_id'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

-- 1.5 Category consistency: products.category_id must be NOT NULL and every
--     product must point to an existing category (no orphans).
SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_TYPE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products' AND COLUMN_NAME = 'category_id';

SELECT p.id AS product_id, p.category_id
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
WHERE c.id IS NULL
ORDER BY p.id;

-- 1.6 Baseline: existing categories. RESOLVE category_id HERE (do not invent).
SELECT id, name, slug, status FROM categories ORDER BY id;

-- 1.7 Baseline: existing products identity/ownership/status.
SELECT id, category_id, seller_id, status FROM products ORDER BY id;

-- 1.8 Baseline: existing indexes and foreign keys on products/categories.
SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('categories', 'products')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('categories', 'products')
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- 1.9 Baseline row counts for existing tables (must be unchanged after migration).
SELECT 'addresses' AS table_name, COUNT(*) AS row_count FROM addresses
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'product_approvals', COUNT(*) FROM product_approvals
UNION ALL SELECT 'product_images', COUNT(*) FROM product_images
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'users', COUNT(*) FROM users;

-- 1.10 Baseline category distribution of products (proves no reassignment).
SELECT category_id, status, COUNT(*) AS product_count
FROM products
GROUP BY category_id, status
ORDER BY category_id, status;

-- 1.11 DUPLICATE DETECTION - run ONLY if brands/subcategories already exist
--      (e.g., a previous partial run). Each query must return ZERO rows.
--      If the tables do not exist yet, skip this block; MySQL will error.
-- SELECT normalized_name, COUNT(*) AS c FROM brands
--   GROUP BY normalized_name HAVING c > 1;
-- SELECT slug, COUNT(*) AS c FROM brands
--   GROUP BY slug HAVING c > 1;
-- SELECT category_id, name, COUNT(*) AS c FROM subcategories
--   GROUP BY category_id, name HAVING c > 1;
-- SELECT category_id, slug, COUNT(*) AS c FROM subcategories
--   GROUP BY category_id, slug HAVING c > 1;

-- 1.12 MANUAL BACKUP GATE
--   Take and verify a full encrypted backup of construction_marketplace BEFORE
--   section 4 (see phase3_step6_filter_schema_draft.sql backup procedure).
--   DDL is not transactional. Run one statement at a time and record success.


/* ==========================================================================
   2. CANONICAL brands TABLE  (one definition only)
   ========================================================================== */
CREATE TABLE brands (
  id              INT NOT NULL AUTO_INCREMENT,
  name            VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) NOT NULL,
  slug            VARCHAR(180) NOT NULL,
  logo_url        VARCHAR(500) NULL,
  status          ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                  ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_brands_normalized_name (normalized_name),
  UNIQUE KEY uq_brands_slug (slug),
  KEY ix_brands_name (name),
  KEY ix_brands_status_name (status, name)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


/* ==========================================================================
   3. CANONICAL subcategories TABLE  (one definition only)
   ========================================================================== */
CREATE TABLE subcategories (
  id          INT NOT NULL AUTO_INCREMENT,
  category_id INT NOT NULL,
  name        VARCHAR(150) NOT NULL,
  slug        VARCHAR(180) NOT NULL,
  status      ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
              ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subcategories_category_name (category_id, name),
  UNIQUE KEY uq_subcategories_category_slug (category_id, slug),
  UNIQUE KEY uq_subcategories_id_category (id, category_id),
  KEY ix_subcategories_category_status_name (category_id, status, name),
  CONSTRAINT fk_subcategories_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


/* ==========================================================================
   4. products RELATIONSHIP  (nullable columns; composite subcategory FK)
   Prerequisites confirmed by preflight 1.4/1.5:
     - products.id and products.category_id are signed INT
     - products.category_id is NOT NULL
     - subcategories.id and subcategories.category_id are signed INT
   ========================================================================== */
ALTER TABLE products
  ADD COLUMN brand_id INT NULL,
  ADD COLUMN subcategory_id INT NULL,
  ADD UNIQUE KEY uq_products_id_category (id, category_id),
  ADD KEY ix_products_brand_category_status (brand_id, category_id, status),
  ADD KEY ix_products_subcategory_category_status (subcategory_id, category_id, status),
  ADD CONSTRAINT fk_products_brand
    FOREIGN KEY (brand_id) REFERENCES brands (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,
  ADD CONSTRAINT fk_products_subcategory_category
    FOREIGN KEY (subcategory_id, category_id)
    REFERENCES subcategories (id, category_id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT;


/* ==========================================================================
   5. FALLBACK (only if preflight 1.5 shows products.category_id is NULLable)
   Replace the composite FK in section 4 with a single-column FK:
   --------------------------------------------------------------------------
   ALTER TABLE products
     ADD COLUMN brand_id INT NULL,
     ADD COLUMN subcategory_id INT NULL,
     ADD KEY ix_products_brand_status (brand_id, status),
     ADD KEY ix_products_subcategory_status (subcategory_id, status),
     ADD CONSTRAINT fk_products_brand
       FOREIGN KEY (brand_id) REFERENCES brands (id)
       ON DELETE RESTRICT ON UPDATE RESTRICT,
     ADD CONSTRAINT fk_products_subcategory
       FOREIGN KEY (subcategory_id) REFERENCES subcategories (id)
       ON DELETE RESTRICT ON UPDATE RESTRICT;
   In fallback mode, category consistency is enforced only in the API layer.
   ========================================================================== */


/* ==========================================================================
   6. POST-MIGRATION VALIDATION  (read-only)
   Compare with the section 1 baseline.
   ========================================================================== */

-- 6.1 New columns exist and are nullable.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'products' AND COLUMN_NAME IN ('brand_id', 'subcategory_id'))
    OR TABLE_NAME IN ('brands', 'subcategories')
  )
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- 6.2 Indexes present.
SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'brands', 'subcategories')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

-- 6.3 Foreign keys present.
SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'subcategories')
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- 6.4 New lookup tables empty (population is a separate, approved step).
SELECT 'brands' AS table_name, COUNT(*) AS row_count FROM brands
UNION ALL SELECT 'subcategories', COUNT(*) FROM subcategories;

-- 6.5 Existing tables unchanged.
SELECT 'categories' AS table_name, COUNT(*) AS row_count FROM categories
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items;

-- 6.6 Category IDs and product ownership/status match the baseline exactly.
SELECT id, name, slug, status FROM categories ORDER BY id;
SELECT id, category_id, seller_id, status FROM products ORDER BY id;

-- 6.7 No product references a missing brand or subcategory.
SELECT p.id AS product_id, p.brand_id, p.subcategory_id
FROM products p
LEFT JOIN brands b ON b.id = p.brand_id
LEFT JOIN subcategories s ON s.id = p.subcategory_id
WHERE (p.brand_id IS NOT NULL AND b.id IS NULL)
   OR (p.subcategory_id IS NOT NULL AND s.id IS NULL)
ORDER BY p.id;

-- 6.8 Category consistency: a product's subcategory must belong to its category.
--     Must return ZERO rows.
SELECT p.id AS product_id, p.category_id AS product_category_id,
       s.category_id AS subcategory_category_id
FROM products p
JOIN subcategories s ON s.id = p.subcategory_id
WHERE s.category_id <> p.category_id
ORDER BY p.id;

-- 6.9 Duplicate detection on the new tables. Each must return ZERO rows.
SELECT normalized_name, COUNT(*) AS c FROM brands
  GROUP BY normalized_name HAVING c > 1;
SELECT slug, COUNT(*) AS c FROM brands
  GROUP BY slug HAVING c > 1;
SELECT category_id, name, COUNT(*) AS c FROM subcategories
  GROUP BY category_id, name HAVING c > 1;
SELECT category_id, slug, COUNT(*) AS c FROM subcategories
  GROUP BY category_id, slug HAVING c > 1;


/* ==========================================================================
   7. NON-TRANSACTIONAL DDL RISK HANDLING
   - MySQL commits each CREATE TABLE / ALTER TABLE immediately. There is no
     all-or-nothing wrapper across these statements.
   - Run the statements ONE AT A TIME, in order, and record success of each.
   - If a statement fails, STOP. Do not blindly rerun this file.
   - Inspect information_schema (TABLES/COLUMNS/STATISTICS/KEY_COLUMN_USAGE)
     and compare actual objects with the recorded successful steps.
   - Freeze all new brand/subcategory writes until the schema is consistent.
   - Keep the app on the pre-migration code path (no brand/subcategory writes)
     while the schema is partial.
   ========================================================================== */


/* ==========================================================================
   8. SAFE ROLLBACK  (manual, gated; run only if the migration must be reverted)
   Export any populated reference values BEFORE dropping columns.
   Prefer a schema-only rollback: it removes only the objects this file added.
   ========================================================================== */

-- 8.1 Export first (outside the project and OneDrive), then verify readability:
--   SELECT id, brand_id, subcategory_id FROM products
--   WHERE brand_id IS NOT NULL OR subcategory_id IS NOT NULL;
--   SELECT * FROM brands;
--   SELECT * FROM subcategories;

-- 8.2 Reverse DDL (one statement at a time, after confirming object names):
-- ALTER TABLE products
--   DROP FOREIGN KEY fk_products_subcategory_category,
--   DROP FOREIGN KEY fk_products_brand,
--   DROP INDEX ix_products_subcategory_category_status,
--   DROP INDEX ix_products_brand_category_status,
--   DROP INDEX uq_products_id_category,
--   DROP COLUMN subcategory_id,
--   DROP COLUMN brand_id;
--
-- DROP TABLE subcategories;
-- DROP TABLE brands;
--
-- If the section 5 fallback was used instead, drop the fallback names:
--   DROP FOREIGN KEY fk_products_subcategory;
--   DROP INDEX ix_products_subcategory_status;
--   DROP INDEX ix_products_brand_status;

-- 8.3 Re-run section 1 baseline queries and confirm every count/ID matches the
--     pre-migration baseline. Escalate any unexpected difference.
-- ============================================================================