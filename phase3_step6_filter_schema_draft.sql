-- Constructor Phase 3 Step 6: normalized product-filter schema
-- DRAFT ONLY. Review and approve before execution.
-- Target: MySQL 8.0.46, construction_marketplace.
-- This file contains no seed data and performs no category/product DML.

/* --------------------------------------------------------------------------
   0. READ-ONLY PREFLIGHT

   Stop if the selected database, MySQL version, existing schema, category IDs,
   or category slugs differ from the expected live database. Do not execute the
   migration section until the preflight output has been reviewed and a verified
   full backup has been made.
   -------------------------------------------------------------------------- */

SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'categories', 'products', 'sellers', 'inventory', 'orders', 'order_items',
    'brands', 'subcategories', 'attribute_definitions', 'attribute_values',
    'product_attribute_values'
  )
ORDER BY TABLE_NAME;

SELECT id, name, slug, status
FROM categories
WHERE id IN (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 21)
ORDER BY id;

-- Save these ordered rowsets as the exact category/product identity baseline.
-- Compare them byte-for-byte with the corresponding post-migration results;
-- counts and status distributions alone cannot prove ID/ownership preservation.
SELECT id, name, slug, status
FROM categories
ORDER BY id;

SELECT id, category_id, seller_id, status
FROM products
ORDER BY id;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT,
       EXTRA, GENERATION_EXPRESSION
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'products'
  AND COLUMN_NAME IN (
    'id', 'category_id', 'seller_id', 'price', 'discount_price',
    'stock_quantity', 'status', 'created_at',
    'brand_id', 'subcategory_id', 'effective_price'
  )
ORDER BY ORDINAL_POSITION;

-- All new foreign-key columns are signed INT in this draft. Confirm the
-- referenced columns have exactly compatible integer types and signedness.
-- If any type differs, revise the new column declarations to match it before
-- execution; do not rely on the DDL failure as the compatibility check.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'categories' AND COLUMN_NAME = 'id')
    OR (TABLE_NAME = 'products' AND COLUMN_NAME IN ('id', 'category_id'))
  )
ORDER BY TABLE_NAME, COLUMN_NAME;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('categories', 'products', 'inventory')
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('categories', 'products', 'inventory')
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- Capture exact baseline counts for every existing table. Save this output
-- with the restricted backup manifest, outside the project and OneDrive.
SELECT 'addresses' AS table_name, COUNT(*) AS row_count FROM addresses
UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
UNION ALL SELECT 'carts', COUNT(*) FROM carts
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'coupons', COUNT(*) FROM coupons
UNION ALL SELECT 'deliveries', COUNT(*) FROM deliveries
UNION ALL SELECT 'delivery_status_history', COUNT(*) FROM delivery_status_history
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'product_approvals', COUNT(*) FROM product_approvals
UNION ALL SELECT 'product_images', COUNT(*) FROM product_images
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'rfq_quotations', COUNT(*) FROM rfq_quotations
UNION ALL SELECT 'rfq_requests', COUNT(*) FROM rfq_requests
UNION ALL SELECT 'seller_payouts', COUNT(*) FROM seller_payouts
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'users', COUNT(*) FROM users;

SELECT category_id, status, COUNT(*) AS product_count
FROM products
GROUP BY category_id, status
ORDER BY category_id, status;

-- Expected duplicate-category identities from the live audit:
--   1  = Cement / cement
--   21 = Cement / cement-rfq (contains the approved Cement product)
--    5 = Electrical / electrical
--   15 = Electricals / electricals
-- Stop if those IDs/slugs or the approved product in category 21 differ.
SELECT p.id AS product_id, p.category_id, c.name AS category_name,
       c.slug AS category_slug, p.seller_id, p.status
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE p.category_id IN (1, 5, 15, 21)
ORDER BY p.category_id, p.id;

/* --------------------------------------------------------------------------
   BACKUP GATE (MANUAL; NO BACKUP IS CREATED BY THIS FILE)

   ENVIRONMENT AND TARGET CHECKS
   1. Use the actual deployment environment, not .env.example (its values are
      placeholders). server.js requires DB_HOST, DB_USER, DB_PASSWORD and
      DB_NAME; DB_NAME must be construction_marketplace. DB_PORT defaults to
      3306 when unset. Compare these values privately with the backup option
      file; never print or paste passwords into a terminal transcript.
   2. Verify the selected server and database with a read-only connection
      identity check (server hostname, port and DATABASE()). Confirm the host,
      port and construction_marketplace target are the intended production DB
      before starting a dump. Do not rely on a default localhost connection.
   3. Confirm mysql, mysqldump, gpg and Python 3 are available and report
      versions.
      Windows PowerShell example:
        Get-Command mysql, mysqldump, gpg, python -ErrorAction Stop
        mysql --version
        mysqldump --version
        gpg --version
        python --version
      POSIX shell equivalent:
        command -v mysql mysqldump gpg python3
        mysql --version
        mysqldump --version
        gpg --version
        python3 --version
      Stop if any required executable is missing. Do not install tools as part
      of this migration step.
   4. After confirming the option file, perform this read-only target check.
      Compare the returned host/port/database privately with the active
      application configuration; do not record credentials in the output:
        mysql --defaults-extra-file="C:\secure\mysql-backup.cnf" --database=construction_marketplace --execute="SELECT @@hostname AS server_host, @@port AS server_port, DATABASE() AS selected_database"
      Require selected_database = construction_marketplace and the expected
      production host/port before proceeding.

   PROTECTED MYSQL OPTION FILE
   Create/provision this file separately, outside the project and OneDrive,
   with access limited to the authorized backup operator/service identity.
   Use the actual verified host and port and a least-privilege account with the
   required dump/metadata privileges. Do not commit the file or reveal its
   contents. Example structure only; replace placeholders securely:

     [client]
     host=<verified DB_HOST>
     port=<verified DB_PORT or 3306>
     user=<authorized backup account>
     password=<secret stored only in this protected file>

   On Windows, verify restrictive NTFS ACLs on the option file and its parent
   directory. On POSIX, restrict the file to its owner (for example mode 600).
   The mysqldump option file must be the first mysqldump option.

   SECURE DESTINATION
   Use a verified external volume that is BitLocker-encrypted (or an approved
   equivalent), is outside both the Constructor project and OneDrive, and is
   not synchronized to a consumer cloud account. Restrict its ACL to authorized
   backup/restore operators; protect the GPG private key separately. Verify the
   destination directory exists, is writable only by authorized identities,
   has adequate free space, and is not a project/OneDrive path. The E: path
   below is illustrative and must be replaced if it is absent or unsuitable.

   FAILURE-CHECKED ENCRYPTED PIPELINE (EXAMPLE; DO NOT RUN FROM THIS DRAFT)
   A normal shell pipeline may report only the final command's status. Use a
   process supervisor that checks both exit codes. This Python 3 standard-
   library example streams mysqldump directly to GPG (no plaintext dump file),
   removes an incomplete output, and fails if either process fails:

     from pathlib import Path
     from shutil import which
     import subprocess

     option_file = Path(r"C:\secure\mysql-backup.cnf")
     target = Path(r"E:\RestrictedEncryptedBackups\Constructor\construction_marketplace_pre_phase3_step6.sql.gpg")
     recipient = "APPROVED_GPG_RECIPIENT_FINGERPRINT"
     database = "construction_marketplace"

     mysqldump = which("mysqldump")
     gpg_path = which("gpg")
     if not mysqldump or not gpg_path:
         raise SystemExit("Required mysqldump or gpg executable is unavailable.")
     if not option_file.is_file() or not target.parent.is_dir():
         raise SystemExit("Protected option file or verified backup directory is unavailable.")
     if target.exists():
         raise SystemExit("Refusing to overwrite an existing backup.")

     dump_args = [
         mysqldump,
         f"--defaults-extra-file={option_file}",
         "--single-transaction", "--routines", "--triggers", "--events",
         "--databases", database,
     ]
     gpg_args = [
         gpg_path, "--batch", "--encrypt", "--recipient", recipient,
         "--output", str(target),
     ]
     dump = gpg = None
     complete = False
     try:
         dump = subprocess.Popen(dump_args, stdout=subprocess.PIPE)
         gpg = subprocess.Popen(gpg_args, stdin=dump.stdout)
         dump.stdout.close()
         gpg_status = gpg.wait()
         dump_status = dump.wait()
         if dump_status != 0 or gpg_status != 0:
             raise RuntimeError(
                 f"Backup failed (mysqldump={dump_status}, gpg={gpg_status})."
             )
         complete = True
     finally:
         if not complete:
             for process in (gpg, dump):
                 if process is not None and process.poll() is None:
                     process.terminate()
             for process in (gpg, dump):
                 if process is not None:
                     process.wait()
             if dump is not None and dump.stdout is not None:
                 dump.stdout.close()
             if target.exists():
                 target.unlink()

   If any process fails or is interrupted, do not accept the output. Confirm
   the failure is reported and the partial encrypted file is removed. Re-run
   only after diagnosing the cause; never leave plaintext dump material.

   INTEGRITY AND ISOLATED RESTORE
   1. After both exit codes are zero, compute SHA-256. Windows command:
      Get-FileHash -Algorithm SHA256 -LiteralPath "E:\RestrictedEncryptedBackups\Constructor\construction_marketplace_pre_phase3_step6.sql.gpg"
      POSIX command: sha256sum "<approved-external-backup-path>"
      Store the checksum in a restricted backup manifest outside the project
      and OneDrive.
   2. Recompute the hash before restore and compare it with the manifest.
      Verify GPG decryption exits successfully to a null sink, so no plaintext
      backup file is left behind. Windows command:
      gpg --batch --decrypt --output NUL "E:\RestrictedEncryptedBackups\Constructor\construction_marketplace_pre_phase3_step6.sql.gpg"
      POSIX command: gpg --batch --decrypt --output /dev/null "<approved-external-backup-path>"
      Restore only on a separate, isolated MySQL instance with no production
      connection or credentials.
      The --databases dump contains CREATE DATABASE/USE statements for
      construction_marketplace; therefore a separate database name on the
      production instance is NOT a safe isolation boundary.
   3. Restore the encrypted dump into construction_marketplace on that isolated
      instance. Compare its exact row counts for all 21 existing tables with
      the pre-migration baseline query above. Also verify the baseline product
      IDs, category IDs, seller ownership, status and stock values. Reject the
      backup if the checksum, GPG exit status, restore, or comparisons fail.
   4. All current tables were designed as InnoDB; reconfirm before relying on
      --single-transaction. Avoid concurrent DDL while the dump is running.
   -------------------------------------------------------------------------- */

/* --------------------------------------------------------------------------
   EXPLICIT CATEGORY MAPPING FOR FUTURE FILTER APIS (REFERENCE CONFIGURATION)

   Keep this allowlist in backend configuration when the new endpoints are
   implemented. It is not SQL and does not change category rows:

   const categoryFilterApiMap = {
     cement:            { categoryIds: [1, 21] },
     "steel-tmt":       { categoryIds: [2] },
     paints:            { categoryIds: [3] },
     plumbing:          { categoryIds: [4] },
     electricals: {
       sources: [
         { categoryId: 5, categorySlug: "electrical" },
         { categoryId: 15, categorySlug: "electricals" }
       ]
     },
     "tools-safety":    { categoryIds: [6] },
     "sanitary-bath":   { categoryIds: [7] },
     "bricks-blocks":   { categoryIds: [8] },
     "plywood-hardware":{ categoryIds: [9] },
     "sand-aggregate":  { categoryIds: [10] }
   };

   The Cement endpoint intentionally reads approved products from IDs 1 and 21
   so the existing category-21 product remains visible at /category/cement.
   This is an API listing rule only: it does not merge, rename, delete, or
   reassign database categories.

   App.jsx routes /category/electricals to ElectricalPage. ElectricalPage sets
   name "Electricals", routeSlug "electricals", and categoryAliases
   ["Electrical"]. CategoryShell matches product display names and category
   slugs against that name, route slug, and alias. The page therefore currently
   includes products from both category ID 5 (Electrical / electrical) and
   category ID 15 (Electricals / electricals). Keep both source entries above
   independently identifiable and query both IDs for the electricals page;
   preserve each product's original category_id and categorySlug in API data.
   Do not update either categories row.

   The API must use only this server-side allowlist, parameterize product
   filters, require p.status = 'approved', and leave GET /api/products and its
   array response unchanged. Preserve current inventory semantics exactly:
     COALESCE(inventory.available_quantity, products.stock_quantity, 0)
   Do not subtract reserved_quantity in this phase.
   -------------------------------------------------------------------------- */

/* --------------------------------------------------------------------------
   1. MIGRATION DDL

   Execute only after explicit approval and successful preflight/backup.
   No IF NOT EXISTS is intentional: an unexpected existing object must stop
   the migration for inspection rather than silently accepting a mismatched
   schema. Run each DDL statement as a separate migration step and record its
   success before continuing.
   -------------------------------------------------------------------------- */

-- Backend should store normalized_name as Unicode-normalized, trimmed,
-- case-folded text with repeated whitespace collapsed.
CREATE TABLE brands (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_brands_normalized_name (normalized_name),
  UNIQUE KEY uq_brands_slug (slug),
  KEY ix_brands_name (name),
  KEY ix_brands_status_name (status, name)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE subcategories (
  id INT NOT NULL AUTO_INCREMENT,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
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

CREATE TABLE attribute_definitions (
  id INT NOT NULL AUTO_INCREMENT,
  category_id INT NOT NULL,
  attribute_key VARCHAR(64) NOT NULL,
  label VARCHAR(100) NOT NULL,
  value_type ENUM('text', 'number', 'boolean') NOT NULL DEFAULT 'text',
  unit VARCHAR(32) NULL,
  is_filterable TINYINT(1) NOT NULL DEFAULT 1,
  is_required TINYINT(1) NOT NULL DEFAULT 0,
  allows_multiple TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attribute_definitions_category_key
    (category_id, attribute_key),
  UNIQUE KEY uq_attribute_definitions_id_category (id, category_id),
  KEY ix_attribute_definitions_category_status
    (category_id, status, is_filterable, sort_order),
  CONSTRAINT fk_attribute_definitions_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE attribute_values (
  id INT NOT NULL AUTO_INCREMENT,
  attribute_id INT NOT NULL,
  value VARCHAR(191) NOT NULL,
  normalized_value VARCHAR(191) NOT NULL,
  -- DECIMAL(12,3) supports values up to 999,999,999.999 at 0.001 precision.
  -- This is sufficient for typical construction specifications; no precision
  -- change is proposed. Revisit only if real data requires finer precision.
  numeric_value DECIMAL(12, 3) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attribute_values_attribute_normalized
    (attribute_id, normalized_value),
  UNIQUE KEY uq_attribute_values_id_attribute (id, attribute_id),
  KEY ix_attribute_values_attribute_status_order
    (attribute_id, status, sort_order, normalized_value),
  CONSTRAINT fk_attribute_values_definition
    FOREIGN KEY (attribute_id) REFERENCES attribute_definitions (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

-- The new columns are nullable to leave all existing products compatible.
-- Existing product IDs, category IDs, seller IDs and statuses are untouched.
ALTER TABLE products
  ADD COLUMN brand_id INT NULL,
  ADD COLUMN subcategory_id INT NULL,
  ADD COLUMN effective_price DECIMAL(12, 2)
    GENERATED ALWAYS AS (
      CASE
        WHEN discount_price IS NOT NULL
          AND discount_price > 0
          AND discount_price < price
        THEN discount_price
        ELSE price
      END
    ) VIRTUAL,
  ADD UNIQUE KEY uq_products_id_category (id, category_id),
  ADD KEY ix_products_brand_category_status
    (brand_id, category_id, status),
  ADD KEY ix_products_subcategory_category_status
    (subcategory_id, category_id, status),
  ADD KEY ix_products_category_status_effective_price
    (category_id, status, effective_price, id),
  ADD KEY ix_products_category_status_created
    (category_id, status, created_at, id),
  ADD CONSTRAINT fk_products_brand
    FOREIGN KEY (brand_id) REFERENCES brands (id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,
  ADD CONSTRAINT fk_products_subcategory_category
    FOREIGN KEY (subcategory_id, category_id)
    REFERENCES subcategories (id, category_id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT;

-- The key allows several distinct values for one product/attribute. The
-- backend must enforce allows_multiple: if it is 0, reject a second value;
-- if it is 1, multiple values may be stored. The foreign keys and indexes
-- below enforce product/category/definition/value consistency, not cardinality.
CREATE TABLE product_attribute_values (
  product_id INT NOT NULL,
  category_id INT NOT NULL,
  attribute_id INT NOT NULL,
  attribute_value_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (product_id, attribute_id, attribute_value_id),
  KEY ix_pav_product_category (product_id, category_id),
  KEY ix_pav_attribute_category (attribute_id, category_id),
  KEY ix_pav_value_attribute (attribute_value_id, attribute_id),
  KEY ix_pav_filter (attribute_id, attribute_value_id, product_id),
  CONSTRAINT fk_pav_product_category
    FOREIGN KEY (product_id, category_id)
    REFERENCES products (id, category_id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_pav_attribute_category
    FOREIGN KEY (attribute_id, category_id)
    REFERENCES attribute_definitions (id, category_id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT,
  CONSTRAINT fk_pav_value_attribute
    FOREIGN KEY (attribute_value_id, attribute_id)
    REFERENCES attribute_values (id, attribute_id)
    ON DELETE RESTRICT
    ON UPDATE RESTRICT
) ENGINE=InnoDB
  DEFAULT CHARACTER SET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;

/* --------------------------------------------------------------------------
   2. POST-MIGRATION VALIDATION SELECTS

   Compare the counts/status distributions with the captured preflight output.
   These statements are read-only.
   -------------------------------------------------------------------------- */

SELECT VERSION() AS mysql_version, DATABASE() AS selected_database;

SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'brands', 'subcategories', 'attribute_definitions', 'attribute_values',
    'product_attribute_values'
  )
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA,
       GENERATION_EXPRESSION
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND (
    (TABLE_NAME = 'products'
      AND COLUMN_NAME IN ('brand_id', 'subcategory_id', 'effective_price'))
    OR TABLE_NAME IN (
      'brands', 'subcategories', 'attribute_definitions', 'attribute_values',
      'product_attribute_values'
    )
  )
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, SEQ_IN_INDEX, COLUMN_NAME
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'products', 'brands', 'subcategories', 'attribute_definitions',
    'attribute_values', 'product_attribute_values'
  )
ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;

SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME,
       REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'products', 'subcategories', 'attribute_definitions', 'attribute_values',
    'product_attribute_values'
  )
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;

-- New lookup tables and the association table must remain empty until
-- separately approved data population/API work begins.
SELECT 'brands' AS table_name, COUNT(*) AS row_count FROM brands
UNION ALL SELECT 'subcategories', COUNT(*) FROM subcategories
UNION ALL SELECT 'attribute_definitions', COUNT(*) FROM attribute_definitions
UNION ALL SELECT 'attribute_values', COUNT(*) FROM attribute_values
UNION ALL SELECT 'product_attribute_values', COUNT(*) FROM product_attribute_values;

-- Compare all existing table counts to the preflight output; none should change.
SELECT 'addresses' AS table_name, COUNT(*) AS row_count FROM addresses
UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
UNION ALL SELECT 'carts', COUNT(*) FROM carts
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'coupons', COUNT(*) FROM coupons
UNION ALL SELECT 'deliveries', COUNT(*) FROM deliveries
UNION ALL SELECT 'delivery_status_history', COUNT(*) FROM delivery_status_history
UNION ALL SELECT 'inventory', COUNT(*) FROM inventory
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'product_approvals', COUNT(*) FROM product_approvals
UNION ALL SELECT 'product_images', COUNT(*) FROM product_images
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'rfq_quotations', COUNT(*) FROM rfq_quotations
UNION ALL SELECT 'rfq_requests', COUNT(*) FROM rfq_requests
UNION ALL SELECT 'seller_payouts', COUNT(*) FROM seller_payouts
UNION ALL SELECT 'sellers', COUNT(*) FROM sellers
UNION ALL SELECT 'users', COUNT(*) FROM users;

SELECT category_id, status, COUNT(*) AS product_count
FROM products
GROUP BY category_id, status
ORDER BY category_id, status;

-- Compare these ordered rowsets byte-for-byte with the preflight baseline.
SELECT id, name, slug, status
FROM categories
ORDER BY id;

SELECT id, category_id, seller_id, status
FROM products
ORDER BY id;

-- Verify both Cement IDs and both Electrical IDs remain separate records.
SELECT p.id AS product_id, p.category_id, c.name AS category_name,
       c.slug AS category_slug, p.seller_id, p.status
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE p.category_id IN (1, 5, 15, 21)
ORDER BY p.category_id, p.id;

-- Verify the generated effective price against the source fields.
SELECT COUNT(*) AS effective_price_mismatch_count
FROM products
WHERE NOT (
  effective_price <=> CASE
    WHEN discount_price IS NOT NULL
      AND discount_price > 0
      AND discount_price < price
    THEN discount_price
    ELSE price
  END
);

-- Verify API availability semantics are unchanged; reserved_quantity is
-- intentionally not subtracted.
SELECT p.id AS product_id,
       COALESCE(i.available_quantity, p.stock_quantity, 0) AS availableQuantity
FROM products AS p
LEFT JOIN inventory AS i ON i.product_id = p.id
WHERE p.status = 'approved'
ORDER BY p.id;

-- The following integrity checks must return zero rows.
SELECT pav.product_id, pav.category_id, pav.attribute_id, pav.attribute_value_id
FROM product_attribute_values AS pav
LEFT JOIN products AS p
  ON p.id = pav.product_id AND p.category_id = pav.category_id
LEFT JOIN attribute_definitions AS ad
  ON ad.id = pav.attribute_id AND ad.category_id = pav.category_id
LEFT JOIN attribute_values AS av
  ON av.id = pav.attribute_value_id AND av.attribute_id = pav.attribute_id
WHERE p.id IS NULL OR ad.id IS NULL OR av.id IS NULL;

-- This validation must return zero rows: single-valued definitions cannot
-- have more than one distinct value per product.
SELECT pav.product_id, pav.attribute_id, ad.allows_multiple,
       COUNT(DISTINCT pav.attribute_value_id) AS value_count
FROM product_attribute_values AS pav
JOIN attribute_definitions AS ad
  ON ad.id = pav.attribute_id AND ad.category_id = pav.category_id
GROUP BY pav.product_id, pav.attribute_id, ad.allows_multiple
HAVING ad.allows_multiple = 0
   AND COUNT(DISTINCT pav.attribute_value_id) > 1;

/* --------------------------------------------------------------------------
   3. ROLLBACK / PARTIAL-FAILURE RECOVERY

   DDL statements are not one transaction. Record the success of each CREATE
   TABLE and the products ALTER TABLE as it runs. If a statement fails, stop
   subsequent DDL and filter-metadata writes. Do not blindly rerun this file.

   PARTIAL-FAILURE PROCEDURE
   1. Keep the application on the pre-migration API path; do not enable new
      filter writes against a partial schema.
   2. Inspect information_schema.TABLES, COLUMNS, STATISTICS,
      KEY_COLUMN_USAGE and REFERENTIAL_CONSTRAINTS. Compare actual objects
      with the recorded successful DDL steps. Confirm dependencies before
      removing anything.
   3. Freeze any new filter-metadata writes. If any filter data or product
      brand_id/subcategory_id values exist, export them first as described
      below. Apply only the reverse operation for an object proven to have
      been created. The rollback block below is a complete-run example, not a
      safe partial-run script.
   4. Recheck all original table counts and product ownership/status/stock
      values against the captured baseline. Escalate unexpected differences;
      do not attempt a full restore automatically.

   FILTER-METADATA EXPORT BEFORE ROLLBACK
   Before dropping any new table or products column, export and verify an
   encrypted copy of:
     - brands
     - subcategories
     - attribute_definitions
     - attribute_values
     - product_attribute_values
     - products.id, products.category_id, products.seller_id,
       products.brand_id and products.subcategory_id for rows with either new
       reference populated
   Keep the export outside the project and OneDrive, under the same restricted
   storage/ACL and encryption requirements as the backup. Record a checksum and
   verify that the export can be read before proceeding. Do not include
   effective_price as source data; it is generated from existing price fields.

   ROLLBACK SAFETY
   Prefer schema-only rollback below: it removes only filter-related tables,
   constraints, indexes and added product columns. It does not delete product,
   seller, user, category, order, cart or inventory rows. Any filter metadata
   stored in those newly added tables/columns is lost unless exported first.

   A full old backup restore can overwrite transactions created after the
   backup. Never restore it over newer production data without a separately
   approved recovery plan that identifies the recovery point, preserves or
   reconciles later transactions, and verifies the restored state.

   Rollback SQL (manual, gated; do not run as part of migration):

   DROP TABLE product_attribute_values;

   ALTER TABLE products
     DROP FOREIGN KEY fk_products_subcategory_category,
     DROP FOREIGN KEY fk_products_brand,
     DROP INDEX ix_products_brand_category_status,
     DROP INDEX ix_products_subcategory_category_status,
     DROP INDEX ix_products_category_status_effective_price,
     DROP INDEX ix_products_category_status_created,
     DROP INDEX uq_products_id_category,
     DROP COLUMN effective_price,
     DROP COLUMN subcategory_id,
     DROP COLUMN brand_id;

   DROP TABLE attribute_values;
   DROP TABLE attribute_definitions;
   DROP TABLE subcategories;
   DROP TABLE brands;

   For recovery from a partial failure, first compare information_schema
   objects with the recorded successful steps, then apply only the corresponding
   reverse operation. Use the verified backup only as a last resort and only
   with an approved recovery plan that accounts for writes made after the
   backup; restoring a full old snapshot can overwrite later transactions.
   -------------------------------------------------------------------------- */
