-- ============================================================================
-- CONSTRUCTOR - Seller Inventory: Stock Movements History Table
-- SEPARATE MIGRATION SQL DRAFT - FOR REVIEW ONLY
-- ============================================================================
-- STATUS: DRAFT. DO NOT EXECUTE until reviewed and explicitly approved.
-- TARGET: MySQL 8.0.x, database `construction_marketplace`.
-- SCOPE : stock_movements table ONLY (no changes to inventory or products).
-- REFERENCES:
--   products.id (INT NOT NULL AUTO_INCREMENT PRIMARY KEY)
--   sellers.id  (INT NOT NULL AUTO_INCREMENT PRIMARY KEY)
--   inventory.product_id (INT NOT NULL, FK -> products.id)
--   inventory.low_stock_alert (INT NOT NULL DEFAULT 5)
-- SAFETY:
--   * PROPOSAL only. Nothing here has been executed.
--   * No existing rows modified or deleted.
--   * Both FKs use ON DELETE RESTRICT to preserve audit trail.
--   * Columns match backend contract: movement_type ENUM('in','out','adjustment'),
--     previous_quantity, new_quantity, quantity_change, reason, reference
-- ============================================================================


/* ==========================================================================
   0. READ-ONLY PREFLIGHT  (safe to run: SELECTs only)
   Run these first and save the output as the migration baseline.
   ========================================================================== */

-- 0.1 Target and version
SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

-- 0.2 Confirm the migration is not being applied twice.
--     Expected: stock_movements ABSENT; products/sellers/inventory PRESENT.
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('products', 'sellers', 'inventory', 'stock_movements')
ORDER BY TABLE_NAME;

-- 0.3 Confirm referenced column types/signedness for FK compatibility.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'products' AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'sellers' AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'inventory' AND COLUMN_NAME = 'product_id')
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

-- 0.4 Baseline row counts for existing tables (must be unchanged after migration).
SELECT 'products' AS table_name, COUNT(*) AS row_count FROM products
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory;


/* ==========================================================================
   1. MIGRATION DDL  (PROPOSAL - execute only after approval + backup)
   Run each statement separately and record success before continuing.
   No IF NOT EXISTS: an unexpected existing object must stop the migration.
   ========================================================================== */

-- 1.1 stock_movements table
--   * product_id FK -> products(id)  ON DELETE RESTRICT
--   * seller_id  FK -> sellers(id)   ON DELETE RESTRICT
--   * movement_type ENUM('in','out','adjustment') matches backend mapAdjustmentTypeToMovementType()
--   * quantity_change = new_quantity - previous_quantity (signed)
--   * reference: optional PO/order/adjustment identifier
--   * created_at auto-populated for audit ordering
CREATE TABLE stock_movements (
  id                BIGINT NOT NULL AUTO_INCREMENT,
  product_id        INT NOT NULL,
  seller_id         INT NOT NULL,
  movement_type     ENUM('in', 'out', 'adjustment') NOT NULL,
  previous_quantity INT NOT NULL,
  new_quantity      INT NOT NULL,
  quantity_change   INT NOT NULL,
  reason            VARCHAR(500) NOT NULL,
  reference         VARCHAR(100) NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_stock_movements_product_created (product_id, created_at),
  KEY ix_stock_movements_seller_created  (seller_id, created_at),
  CONSTRAINT fk_stock_movements_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,
  CONSTRAINT fk_stock_movements_seller
    FOREIGN KEY (seller_id) REFERENCES sellers (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


/* ==========================================================================
   2. POST-MIGRATION VALIDATION  (read-only)
   Compare with the section 0 baseline.
   ========================================================================== */

-- 2.1 Table exists with correct columns, types, and constraints.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'stock_movements'
ORDER BY ORDINAL_POSITION;

-- 2.2 Indexes and foreign keys present.
SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'stock_movements'
ORDER BY INDEX_NAME, SEQ_IN_INDEX;

SELECT CONSTRAINT_NAME, TABLE_NAME, REFERENCED_TABLE_NAME, DELETE_RULE, UPDATE_RULE
FROM information_schema.REFERENTIAL_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = DATABASE()
  AND TABLE_NAME = 'stock_movements'
ORDER BY CONSTRAINT_NAME;

-- 2.3 Existing tables unchanged.
SELECT 'products' AS table_name, COUNT(*) AS row_count FROM products
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory;

-- 2.4 No orphaned stock_movements rows (FKs enforce this, but verify).
SELECT sm.id
FROM stock_movements sm
LEFT JOIN products p ON p.id = sm.product_id
LEFT JOIN sellers s ON s.id = sm.seller_id
WHERE p.id IS NULL OR s.id IS NULL
ORDER BY sm.id;


-- ============================================================================
-- 3. NON-TRANSACTIONAL DDL RISK
--    - MySQL commits CREATE TABLE immediately; there is no rollback wrapper.
--    - Run the single statement, then confirm section 2 before deploying code.
--    - If it fails, STOP and inspect information_schema; do not blindly rerun.
-- ============================================================================


/* ==========================================================================
   4. ROLLBACK  (manual, gated; run only if the migration must be reverted)
   Export any populated data BEFORE dropping the table.
   Prefer a schema-only rollback: it removes only the objects this file added.
   ========================================================================== */

-- 4.1 Export first (outside the project/OneDrive), e.g.:
--   SELECT * FROM stock_movements;

-- 4.2 Reverse DDL (one statement at a time, after confirming object names):
-- DROP TABLE stock_movements;

-- 4.3 Re-run section 0 baseline queries and confirm every count/ID matches the
--     pre-migration baseline. Escalate any unexpected difference.
-- ============================================================================