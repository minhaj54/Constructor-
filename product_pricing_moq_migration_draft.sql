-- ============================================================================
-- CONSTRUCTOR - Product Pricing & MOQ Management
-- SEPARATE MIGRATION SQL DRAFT - FOR REVIEW ONLY
-- ============================================================================
-- STATUS: DRAFT. DO NOT EXECUTE until reviewed and explicitly approved.
-- TARGET: MySQL 8.0.x, database `construction_marketplace`.
-- SCOPE : adds products.mrp (Maximum Retail Price). No other column is added.
--
-- EXISTING COLUMNS (already present, do NOT re-add):
--   products.price              -> selling price (required, already used)
--   products.discount_price     -> legacy optional sale price (already used)
--   products.min_order_quantity -> MOQ (already used by queries and INSERT)
--   products.unit               -> unit of measure (already used)
--
-- DO NOT overwrite the existing drafts:
--   brand_subcategory_migration_draft.sql
--   brand_subcategory_canonical_migration.sql
--   phase3_step6_filter_schema_draft.sql
--
-- SAFETY:
--   * PROPOSAL only. Nothing here has been executed.
--   * No existing row is updated or deleted. The new column is NULLable.
--   * Products without an MRP remain valid; the app treats NULL as "no MRP".
-- ============================================================================


/* ==========================================================================
   1. READ-ONLY PREFLIGHT
   ========================================================================== */

-- 1.1 Target and version
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

-- 1.2 Confirm the products pricing columns that already exist and whether mrp does.
--     Expected: price, discount_price, min_order_quantity, unit PRESENT;
--               mrp ABSENT (otherwise STOP - already migrated).
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME IN ('id', 'price', 'discount_price', 'min_order_quantity', 'unit', 'mrp')
ORDER BY ORDINAL_POSITION;

-- 1.3 Baseline: products pricing snapshot (proves no data change after migration).
SELECT id, seller_id, category_id, price, discount_price, min_order_quantity, unit, status
FROM products
ORDER BY id;

-- 1.4 Baseline row count.
SELECT COUNT(*) AS product_count FROM products;


/* ==========================================================================
   2. MIGRATION DDL  (PROPOSAL - execute only after approval + backup)
   Run as a single statement and record success.
   ========================================================================== */

-- 2.1 Add MRP. NULLable so existing products keep working (NULL = no MRP).
ALTER TABLE products
  ADD COLUMN mrp DECIMAL(12,2) NULL AFTER price;


/* ==========================================================================
   3. POST-MIGRATION VALIDATION  (read-only)
   ========================================================================== */

-- 3.1 Column exists, is nullable, and is positioned after price.
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, ORDINAL_POSITION
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME = 'mrp';

-- 3.2 Existing rows unchanged (compare with 1.3/1.4).
SELECT COUNT(*) AS product_count,
       SUM(mrp IS NULL) AS null_mrp_count,
       SUM(price IS NULL OR price <= 0) AS invalid_price_count,
       SUM(min_order_quantity IS NULL OR min_order_quantity < 1) AS invalid_moq_count
FROM products;

-- 3.3 No product has an MRP lower than its selling price.
--     Must return ZERO rows. (App also rejects this on write.)
SELECT id, price, mrp
FROM products
WHERE mrp IS NOT NULL AND mrp < price
ORDER BY id;


/* ==========================================================================
   4. NON-TRANSACTIONAL DDL RISK
   - MySQL commits ALTER TABLE immediately; there is no rollback wrapper.
   - Run the single statement, then confirm 3.1-3.3 before deploying new code.
   - If it fails, STOP and inspect information_schema; do not blindly rerun.
   ========================================================================== */


/* ==========================================================================
   5. SAFE ROLLBACK  (manual, gated)
   Export nothing new: the column is empty for existing rows. Drop it to revert.
   ========================================================================== */

-- 5.1 Confirm the column is still empty before dropping.
-- SELECT COUNT(*) FROM products WHERE mrp IS NOT NULL;

-- 5.2 Reverse DDL (one statement, after confirming the column name):
-- ALTER TABLE products DROP COLUMN mrp;

-- 5.3 Re-run section 1 baseline and confirm counts/IDs match.
-- ============================================================================