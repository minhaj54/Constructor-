-- ============================================================================
-- CONSTRUCTOR - Brand Management & Subcategory Management
-- SEPARATE MIGRATION SQL DRAFT - FOR REVIEW ONLY
-- ============================================================================
-- STATUS: DRAFT. DO NOT EXECUTE until reviewed and explicitly approved.
-- TARGET: MySQL 8.0.x, database `construction_marketplace`.
-- SCOPE : brands table, subcategories table, products.brand_id,
--         products.subcategory_id, indexes and foreign keys ONLY.
-- OUT OF SCOPE: attribute tables, effective_price, seed/DML data.
--
-- RELATIONSHIP TO EXISTING DRAFT:
--   `phase3_step6_filter_schema_draft.sql` already proposes `brands` and
--   `subcategories` (plus attribute tables). This file is a focused, narrower
--   alternative for Brand + Subcategory only and ADDS the requested
--   `brands.logo_url`. Do NOT run both. Reviewer must choose one canonical
--   design. This draft's preflight stops if `brands`/`subcategories` exist.
--
-- SAFETY CONTRACT:
--   * All DDL below is a PROPOSAL. Nothing here has been executed.
--   * Existing products/categories/sellers/orders are never modified or deleted.
--   * products.brand_id and products.subcategory_id are NULLABLE so all existing
--     products remain valid.
--   * No category IDs are hardcoded or invented. Subcategories are mapped by the
--     live `categories` row resolved during the population phase (separate step).
-- ============================================================================


/* ==========================================================================
   0. READ-ONLY PREFLIGHT  (safe to run: SELECTs only)
   Run these first and save the output as the migration baseline.
   ========================================================================== */

-- 0.1 Target and version
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

-- 0.2 Confirm the migration is not being applied twice and that prerequisites exist.
--     Expected: brands/subcategories/product_attribute_values are ABSENT;
--     categories/products/sellers are PRESENT.
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'categories', 'products', 'sellers', 'inventory',
    'brands', 'subcategories'
  )
ORDER BY TABLE_NAME;

-- 0.3 Confirm products has no brand/subcategory columns yet.
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME IN ('id', 'category_id', 'seller_id', 'brand_id', 'subcategory_id')
ORDER BY ORDINAL_POSITION;

-- 0.4 Confirm referenced column types/signedness for FK compatibility.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'categories' AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'products' AND COLUMN_NAME IN ('id', 'category_id'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

-- 0.5 Baseline: existing categories (RESOLVE category_id HERE - do not invent IDs).
--     Keep this ordered rowset to prove IDs are preserved after migration.
SELECT id, name, slug, status
FROM categories
ORDER BY id;

-- 0.6 Baseline: existing products identity/ownership/status.
SELECT id, category_id, seller_id, status
FROM products
ORDER BY id;

-- 0.7 Baseline: existing indexes and foreign keys on products/categories.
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

-- 0.8 Baseline row counts for existing tables (must be unchanged after migration).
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

-- 0.9 Baseline category distribution of products (proves no reassignment).
SELECT category_id, status, COUNT(*) AS product_count
FROM products
GROUP BY category_id, status
ORDER BY category_id, status;

-- 0.10 MANUAL BACKUP GATE
--   Take and verify a full encrypted backup of construction_marketplace BEFORE
--   running section 1. Follow the backup procedure in
--   phase3_step6_filter_schema_draft.sql. Do not proceed without a verified,
--   restorable backup. DDL is not transactional; run one statement at a time
--   and record success.


/* ==========================================================================
   1. MIGRATION DDL  (PROPOSAL - execute only after approval + backup)
   Run each statement separately and record success before continuing.
   No IF NOT EXISTS: an unexpected existing object must stop the migration.
   ========================================================================== */

-- 1.1 Brands
-- Uniqueness strategy:
--   * UNIQUE(name) + utf8mb4_0900_ai_ci => case- and accent-insensitive, so
--     'UltraTech', 'ultratech' and 'ÜltraTech' cannot duplicate.
--   * UNIQUE(slug) => URL-safe identity.
--   * Backend must TRIM and collapse repeated whitespace before insert/update
--     because 0900_ai_ci is NO PAD (trailing spaces are significant).
CREATE TABLE brands (
  id          INT NOT NULL AUTO_INCREMENT,
  name        VARCHAR(150) NOT NULL,
  slug        VARCHAR(180) NOT NULL,
  logo_url    VARCHAR(500) NULL,
  status      ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
              ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_brands_name (name),
  UNIQUE KEY uq_brands_slug (slug),
  KEY ix_brands_status_name (status, name)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

-- 1.2 Subcategories
--   * Belongs to an existing category via FK.
--   * UNIQUE(category_id, name) prevents duplicate names within a category.
--   * UNIQUE(category_id, slug) prevents duplicate slugs within a category.
--   * UNIQUE(id, category_id) is included to allow the optional composite FK
--     (products.subcategory_id + products.category_id) described in section 3.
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

-- 1.3 Connect products to brands and subcategories.
--   * Both columns are NULLABLE so existing products are untouched.
--   * No UPDATE of existing rows: new products populate them at insert time.
ALTER TABLE products
  ADD COLUMN brand_id INT NULL,
  ADD COLUMN subcategory_id INT NULL,
  ADD KEY ix_products_brand_status (brand_id, status),
  ADD KEY ix_products_subcategory_status (subcategory_id, status),
  ADD CONSTRAINT fk_products_brand
    FOREIGN KEY (brand_id) REFERENCES brands (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,
  ADD CONSTRAINT fk_products_subcategory
    FOREIGN KEY (subcategory_id) REFERENCES subcategories (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT;


/* ==========================================================================
   2. POST-MIGRATION VALIDATION  (read-only)
   Compare with the section 0 baseline.
   ========================================================================== */

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'products'
      AND COLUMN_NAME IN ('brand_id', 'subcategory_id'))
    OR TABLE_NAME IN ('brands', 'subcategories')
  )
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'brands', 'subcategories')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'subcategories')
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- New lookup tables must be empty until the separate population step runs.
SELECT 'brands' AS table_name, COUNT(*) AS row_count FROM brands
UNION ALL SELECT 'subcategories', COUNT(*) FROM subcategories;

-- Existing tables must be unchanged.
SELECT 'categories' AS table_name, COUNT(*) AS row_count FROM categories
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items;

-- Category IDs and product ownership/status must match the baseline exactly.
SELECT id, name, slug, status FROM categories ORDER BY id;
SELECT id, category_id, seller_id, status FROM products ORDER BY id;

-- No product may reference a missing brand/subcategory.
SELECT p.id AS product_id, p.brand_id, p.subcategory_id
FROM products p
LEFT JOIN brands b ON b.id = p.brand_id
LEFT JOIN subcategories s ON s.id = p.subcategory_id
WHERE (p.brand_id IS NOT NULL AND b.id IS NULL)
   OR (p.subcategory_id IS NOT NULL AND s.id IS NULL)
ORDER BY p.id;


/* ==========================================================================
   3. OPTIONAL HARDENING (review separately; not required by the task)
   Enforce that a product's subcategory belongs to the product's own category.
   Requires products.category_id to be NOT NULL and the UNIQUE(id, category_id)
   index above. If adopted, replace fk_products_subcategory with:
   --------------------------------------------------------------------------
   ALTER TABLE products
     DROP FOREIGN KEY fk_products_subcategory,
     ADD CONSTRAINT fk_products_subcategory_category
       FOREIGN KEY (subcategory_id, category_id)
       REFERENCES subcategories (id, category_id)
       ON DELETE RESTRICT
       ON UPDATE RESTRICT;
   --------------------------------------------------------------------------
   ========================================================================== */


/* ==========================================================================
   4. ROLLBACK  (manual, gated; run only if the migration must be reverted)
   Export any populated brand_id/subcategory_id values BEFORE dropping columns.
   Prefer a schema-only rollback: it removes only the objects this file added.
   ========================================================================== */

-- 4.1 Export first (outside the project/OneDrive), e.g.:
--   SELECT id, brand_id, subcategory_id FROM products
--   WHERE brand_id IS NOT NULL OR subcategory_id IS NOT NULL;
--   SELECT * FROM brands;
--   SELECT * FROM subcategories;

-- 4.2 Reverse DDL (one statement at a time, after confirming object names):
-- ALTER TABLE products
--   DROP FOREIGN KEY fk_products_subcategory,
--   DROP FOREIGN KEY fk_products_brand,
--   DROP INDEX ix_products_brand_status,
--   DROP INDEX ix_products_subcategory_status,
--   DROP COLUMN subcategory_id,
--   DROP COLUMN brand_id;
--
-- DROP TABLE subcategories;
-- DROP TABLE brands;

-- 4.3 Re-run section 0 baseline queries and confirm every count/ID matches the
--     pre-migration baseline. Escalate any unexpected difference.
-- ============================================================================