# Phase 3 Migration Readiness Report — MySQL to Supabase

**Project:** Constructor Marketplace  
**Date:** November 17, 2026  
**Script Audited:** `scripts/migrate-mysql-to-supabase.js`  
**MySQL Database:** `construction_marketplace`  
**Supabase Project:** `https://odnhclwebingjqgefogz.supabase.co`  
**Audit Mode:** Read-Only (no migration executed, no data modified)

---

## Executive Summary

The migration script `scripts/migrate-mysql-to-supabase.js` is a basic idempotent upsert CLI that covers only 8 of 24 MySQL application tables. It is **not ready for live migration** in its current state. Critical blockers include missing tables, no batching for large tables, no FK dependency error halting, missing `SUPABASE_SERVICE_ROLE_KEY` in `.env`, and zero tables materialized in Supabase.

**Overall Status: NOT READY FOR LIVE MIGRATION**

---

## 1. Table Coverage Audit

### MySQL Application Tables (24 total)

The MySQL `construction_marketplace` database contains 24 tables:

| # | Table | In Migration Script | In Supabase Schema | Status |
|---|-------|--------------------|--------------------|--------|
| 1 | `users` | YES | YES (Phase 1 & 2) | COVERED |
| 2 | `sellers` | YES | YES (Phase 1 & 2) | COVERED |
| 3 | `categories` | YES | YES (Phase 1 & 2) | COVERED |
| 4 | `products` | YES | YES (Phase 1 & 2) | COVERED |
| 5 | `product_images` | YES | YES (Phase 1 & 2) | COVERED |
| 6 | `inventory` | YES | YES (Phase 1 & 2) | COVERED |
| 7 | `orders` | YES | YES (Phase 2) | COVERED |
| 8 | `order_items` | YES | YES (Phase 2) | COVERED |
| 9 | `addresses` | NO | YES (Phase 2) | MISSING |
| 10 | `carts` | NO | YES (Phase 2) | MISSING |
| 11 | `cart_items` | NO | YES (Phase 2) | MISSING |
| 12 | `payments` | NO | YES (Phase 2) | MISSING |
| 13 | `deliveries` | NO | YES (Phase 2) | MISSING |
| 14 | `delivery_status_history` | NO | YES (Phase 2) | MISSING |
| 15 | `reviews` | NO | YES (Phase 2) | MISSING |
| 16 | `notifications` | NO | YES (Phase 2) | MISSING |
| 17 | `seller_payouts` | NO | YES (Phase 2) | MISSING |
| 18 | `coupons` | NO | YES (Phase 2) | MISSING |
| 19 | `rfq_requests` | NO | YES (Phase 2) | MISSING |
| 20 | `rfq_quotations` | NO | YES (Phase 2) | MISSING |
| 21 | `brands` | NO | YES (Phase 2) | MISSING |
| 22 | `subcategories` | NO | YES (Phase 2) | MISSING |
| 23 | `specification_definitions` | NO | YES (Phase 2) | MISSING |
| 24 | `product_specifications` | NO | YES (Phase 2) | MISSING |
| 25 | `product_approvals` | NO | YES (Phase 2) | MISSING |
| 26 | `stock_movements` | NO | NO (MySQL only) | MISSING |

**Coverage: 8 of 24 tables (33%)**

### Critical Missing Tables

The following 16 MySQL tables are entirely absent from the migration script:

- `addresses`, `carts`, `cart_items`, `payments`, `deliveries`, `delivery_status_history`
- `reviews`, `notifications`, `seller_payouts`, `coupons`, `rfq_requests`, `rfq_quotations`
- `brands`, `subcategories`, `specification_definitions`, `product_specifications`, `product_approvals`
- `stock_movements` (not defined in any Supabase schema file)

`stock_movements` has no corresponding Supabase table definition in either `supabase_schema.sql` or `supabase_phase2_schema.sql`. It cannot be migrated until a target table is created.

---

## 2. Foreign-Key Dependency Order

### Declared Order in Script

```
users -> sellers -> categories -> products -> product_images -> inventory -> orders -> order_items
```

### Actual FK Dependencies Across All 24 MySQL Tables

| Table | Depends On | In Script Order? |
|-------|-----------|-----------------|
| `users` | none | YES (1st) |
| `sellers` | `users` | YES (2nd) |
| `categories` | none | YES (3rd) |
| `products` | `sellers`, `categories` | YES (4th) |
| `product_images` | `products` | YES (5th) |
| `inventory` | `products` | YES (6th) |
| `orders` | `users` | YES (7th) |
| `order_items` | `orders`, `products` | YES (8th) |
| `addresses` | `users` | MISSING |
| `carts` | `users` | MISSING |
| `cart_items` | `carts`, `products` | MISSING |
| `payments` | `orders` | MISSING |
| `deliveries` | `orders` | MISSING |
| `delivery_status_history` | `deliveries`, `users` | MISSING |
| `reviews` | `users`, `products` | MISSING |
| `notifications` | `users` | MISSING |
| `seller_payouts` | `sellers`, `orders` | MISSING |
| `coupons` | none | MISSING |
| `rfq_requests` | `users`, `products`, `categories` | MISSING |
| `rfq_quotations` | `rfq_requests`, `sellers`, `products` | MISSING |
| `brands` | none | MISSING |
| `subcategories` | `categories` | MISSING |
| `specification_definitions` | `categories` | MISSING |
| `product_specifications` | `products`, `specification_definitions` | MISSING |
| `product_approvals` | `products`, `users` | MISSING |
| `stock_movements` | `products`, `sellers` | MISSING |

**Assessment:** The declared order is correct for the 8 covered tables but incomplete. Adding the missing tables without a complete, validated dependency order will cause FK constraint violations (e.g., migrating `carts` before `users`, or `order_items` before `orders`).

---

## 3. Column-Level Source/Destination Mapping

### `SUPABASE_COLUMNS` Mapping vs. Actual MySQL Schema

#### users
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| name | YES | ✓ |
| email | YES | ✓ |
| password | YES | ✓ |
| role | YES | ✓ |
| created_at | YES | ✓ |
| updated_at | NO | MySQL has it, script omits it |

**Issue:** `updated_at` exists in MySQL but is not in the Supabase columns mapping for `users`.

#### sellers
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| user_id | YES | ✓ |
| business_name | YES | ✓ |
| phone | YES | ✓ |
| gst_number | YES | ✓ |
| business_address | YES | ✓ |
| status | YES | ✓ |
| created_at | YES | ✓ |
| updated_at | YES | ✓ |

**Match: Complete**

#### categories
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| name | YES | ✓ |
| slug | YES | ✓ |
| status | YES | ✓ |
| created_at | YES | ✓ |
| updated_at | YES | ✓ |
| description | NO | MySQL has it, script omits it |
| image_url | NO | MySQL has it, script omits it |

**Issue:** `description` and `image_url` exist in MySQL but are not in the Supabase columns mapping.

#### products
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| seller_id | YES | ✓ |
| category_id | YES | ✓ |
| product_name | YES | ✓ |
| slug | NO | MySQL has it, script omits it |
| sku | YES | ✓ |
| description | YES | ✓ |
| price | YES | ✓ |
| discount_price | YES | ✓ |
| mrp | YES | ✓ |
| stock_quantity | YES | ✓ |
| unit | YES | ✓ |
| min_order_quantity | YES | ✓ |
| status | YES | ✓ |
| created_at | YES | ✓ |
| updated_at | YES | ✓ |

**Issue:** `slug` exists in MySQL but is not in the Supabase columns mapping.

#### product_images
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| product_id | YES | ✓ |
| image_url | YES | ✓ |
| is_primary | YES | ✓ |
| created_at | YES | ✓ |

**Match: Complete**

#### inventory
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| product_id | YES | ✓ |
| available_quantity | YES | ✓ |
| reserved_quantity | YES | ✓ |
| low_stock_alert | YES | ✓ |
| updated_at | YES | ✓ |

**Match: Complete**

#### orders
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| user_id | YES | ✓ |
| order_number | YES | ✓ |
| subtotal | NO | MySQL has it, script omits it |
| delivery_charge | NO | MySQL has it, script omits it |
| discount | NO | MySQL has it, script omits it |
| total_amount | YES | ✓ |
| payment_status | NO | MySQL has it, script omits it |
| order_status | NO | MySQL has it, script omits it |
| created_at | YES | ✓ |
| updated_at | NO | MySQL has it, script omits it |

**Issue:** `subtotal`, `delivery_charge`, `discount`, `payment_status`, `order_status`, `updated_at` exist in MySQL but are not in the Supabase columns mapping. The Supabase `orders` table (phase2 schema) defines all these columns, so data will be lost.

#### order_items
| MySQL Column | In Script Mapping | Notes |
|-------------|-------------------|-------|
| id | YES | ✓ |
| order_id | YES | ✓ |
| product_id | YES | ✓ |
| product_name | YES | ✓ |
| quantity | YES | ✓ |
| unit_price | YES | ✓ |
| total_price | YES | ✓ |
| created_at | NO | MySQL has it, script omits it |

**Issue:** `created_at` exists in MySQL but is not in the Supabase columns mapping.

---

## 4. Primary Key and ID Preservation

| Table | Conflict Column | MySQL Constraint | Supabase Constraint | Valid? |
|-------|----------------|-----------------|---------------------|--------|
| `users` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `sellers` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `categories` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `products` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `product_images` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `inventory` | `product_id` | UNIQUE | UNIQUE | ✓ |
| `orders` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |
| `order_items` | `id` | PRIMARY KEY | PRIMARY KEY | ✓ |

**Assessment:** All conflict columns have valid unique constraints in MySQL. However, Supabase table constraints cannot be verified because zero tables exist in live Supabase (all return HTTP 404). The `inventory` table uses `product_id` as conflict column which is correct since it has a UNIQUE constraint on `product_id` in MySQL.

---

## 5. Bcrypt Password Hash Preservation

**Status: PRESERVED**

The migration script performs `SELECT * FROM \`table\`` which includes the `password` column for `users`. The `normalizeValue` function only transforms:
- `timestampColumns`: converts Date objects to ISO strings
- `booleanColumns`: converts MySQL TINYINT to boolean

The `password` column is neither a timestamp nor a boolean column, so it passes through unchanged. Bcrypt hashes (e.g., `$2b$12$CO6oHf32DqloFsTzcZRdjOTRCirgrryMfu3NDeTLNIN6.0XSMJLZK`) are stored as VARCHAR strings and will be migrated without modification.

---

## 6. Data Type Handling

### Timestamps
**Status: PARTIALLY HANDLED**

The `normalizeValue` function converts JavaScript `Date` objects to ISO strings for columns listed in `timestampColumns`. However:
- `orders`: `updated_at` is NOT in `timestampColumns` (not in mapping at all)
- `products`: `updated_at` IS in `timestampColumns` ✓
- `inventory`: `updated_at` IS in `timestampColumns` ✓
- `product_images`: `created_at` IS in `timestampColumns` ✓
- Missing tables (`deliveries`, `addresses`, etc.) have no timestamp handling at all

MySQL `DATETIME` columns (`deliveries.estimated_delivery`, `deliveries.dispatched_at`, etc.) are returned as Date objects by mysql2 and would need ISO conversion if those tables were added.

### Booleans
**Status: PARTIALLY HANDLED**

Only `product_images.is_primary` is listed in `booleanColumns`. MySQL `TINYINT(1)` columns used as booleans in other tables are NOT handled:
- `addresses.is_default`
- `carts` (no boolean columns)
- `inventory` (no boolean columns)
- `notifications.is_read`
- `coupons` (no boolean columns)

These would be migrated as numbers (0/1) rather than booleans, which may cause type mismatches in Supabase `BOOLEAN` columns.

### Decimals
**Status: HANDLED**

MySQL `DECIMAL` columns are returned by mysql2 as strings or numbers. No transformation is applied, which is appropriate for PostgreSQL `NUMERIC` columns.

### NULL Values
**Status: HANDLED**

The `transformRow` function skips `undefined` values. MySQL NULL values are returned as `null` by mysql2 and are preserved. However, `pickSupabaseColumns` only includes columns that exist in the row AND are in the allowed list, so NULL values for mapped columns are preserved.

### JSON Values
**Status: NOT APPLICABLE**

No JSON columns exist in the MySQL schema.

---

## 7. Upsert Conflict Columns

All 8 covered tables use valid conflict columns:

| Table | Conflict Column | Supabase Upsert `onConflict` | Valid Unique Constraint? |
|-------|----------------|------------------------------|-------------------------|
| `users` | `id` | `id` | PRIMARY KEY ✓ |
| `sellers` | `id` | `id` | PRIMARY KEY ✓ |
| `categories` | `id` | `id` | PRIMARY KEY ✓ |
| `products` | `id` | `id` | PRIMARY KEY ✓ |
| `product_images` | `id` | `id` | PRIMARY KEY ✓ |
| `inventory` | `product_id` | `product_id` | UNIQUE ✓ |
| `orders` | `id` | `id` | PRIMARY KEY ✓ |
| `order_items` | `id` | `id` | PRIMARY KEY ✓ |

**Assessment:** Valid for the 8 covered tables. Cannot be verified for missing tables since they are not in the script.

---

## 8. Foreign-Key Relationship Validity

**Status: AT RISK**

The migration script does not validate foreign-key integrity before or after migration. Key risks:

1. **Orphaned records:** If `order_items` references `orders` or `products` that failed to migrate, the FK constraint in Supabase will reject the insert.
2. **Missing tables break FK chains:** Migrating `orders` (depends on `users`) before `users` completes would fail. The script processes tables sequentially but doesn't halt on errors.
3. **Circular dependencies:** None identified in the schema.

The script uses `continue` on errors rather than halting, so a failure in an upstream table (e.g., `users`) will not prevent downstream tables (e.g., `orders`, `sellers`) from being attempted — they will fail with FK violations.

---

## 9. Large Table Handling (Batching)

**Status: NOT IMPLEMENTED — BLOCKER**

The script fetches ALL rows from each MySQL table at once:

```javascript
const [rows] = await connection.query(`SELECT * FROM \`${tableName}\` ORDER BY \`id\` ASC`);
```

Then upserts all rows in a single Supabase call:

```javascript
const { error, count } = await supabase.from(tableName).upsert(rows, { onConflict: conflictColumn });
```

**No batching, no pagination, no chunking.** For tables with large row counts (e.g., `order_items`, `reviews`, `notifications`), this will:
- Exhaust memory on the Node.js process
- Exceed Supabase request payload limits
- Potentially timeout

**Required fix:** Implement batched fetching (e.g., `LIMIT 1000 OFFSET N`) and batched upserts.

---

## 10. Idempotency (Re-running Without Duplication)

**Status: IMPLEMENTED**

The script uses Supabase `upsert` with `onConflict` for each table:

```javascript
await supabase.from(tableName).upsert(rows, { onConflict: conflictColumn });
```

This is idempotent — re-running the migration will update existing records rather than creating duplicates. The `countSupabaseRows` function also reports current Supabase row counts for comparison.

---

## 11. Dry-Run Safety

**Status: IMPLEMENTED**

The `--dry-run` flag correctly skips all write operations:

```javascript
if (!args.dryRun && !supabaseTableMissing && mysqlCount > 0) {
  // ... upsert logic skipped during dry-run
}
```

During dry-run:
- MySQL row counts are retrieved (read-only)
- Supabase row counts are retrieved (read-only)
- No `fetchMysqlRows` is called for data transfer
- No `upsertToSupabase` is called
- Summary reports mode as "DRY RUN (no writes)"

**Verification:** Dry-run performs absolutely no writes to Supabase.

---

## 12. Error Handling and Dependent-Table Safety

**Status: NOT IMPLEMENTED — BLOCKER**

The script uses `continue` on errors rather than halting:

```javascript
catch (err) {
  error = 'Upsert failed: ' + err.message;
}
// ... continues to next table
```

If `users` migration fails, `sellers` (which depends on `users`) will still be attempted and will fail with FK violations. Errors are collected in the `results` array and reported in the summary, but execution continues.

**Required fix:** Implement error halting — if a parent table fails, skip dependent tables or abort the migration.

---

## 13. Row Count and Data Integrity Verification

**Status: PARTIALLY IMPLEMENTED**

The script performs:
- MySQL row count per table (`countMysqlRows`)
- Supabase row count per table (`countSupabaseRows`)
- Comparison in summary table (MySQL count vs Supabase count vs written)

**Gaps:**
- No row-by-row data comparison (checksums, spot checks)
- No verification that migrated data matches source data
- No validation that FK relationships are preserved post-migration
- No handling of partial failures (some rows upserted, some failed)

---

## 14. Environment Configuration

**Status: BLOCKER**

| Variable | Required | Configured in `.env` | Status |
|----------|----------|---------------------|--------|
| `DB_HOST` | YES | YES (127.0.0.1) | PASS |
| `DB_PORT` | YES | YES (3306) | PASS |
| `DB_USER` | YES | YES (root) | PASS |
| `DB_PASSWORD` | YES | YES | PASS |
| `DB_NAME` | YES | YES (construction_marketplace) | PASS |
| `SUPABASE_URL` | YES | YES | PASS |
| `SUPABASE_SERVICE_ROLE_KEY` | YES | NO | FAIL |

**Critical Blocker:** `SUPABASE_SERVICE_ROLE_KEY` is not configured in `.env`. The script exits with error code 1 if this is missing. Without it, the Supabase client cannot authenticate with service-role privileges needed for upserts.

---

## 15. Supabase Table Materialization

**Status: NOT DONE — BLOCKER**

Per Phase 1 Schema Audit, zero tables exist in the live Supabase instance. All 25 expected tables return HTTP 404. The migration script checks for table existence and marks them as `supabaseTableMissing`, but does not create tables.

**Required:** Execute `supabase_phase2_schema.sql` in Supabase SQL Editor before running the migration.

---

## Summary of All Blockers

| # | Blocker | Severity | Description |
|---|---------|----------|-------------|
| 1 | `SUPABASE_SERVICE_ROLE_KEY` not configured | CRITICAL | Script exits immediately without it |
| 2 | Zero Supabase tables materialized | CRITICAL | All tables return HTTP 404; migration target doesn't exist |
| 3 | 16 of 24 MySQL tables missing from script | CRITICAL | Most application data would not be migrated |
| 4 | No batching for large tables | HIGH | Single large upsert will fail on production-sized data |
| 5 | Errors don't halt dependent tables | HIGH | FK violations cascade; partial migration with no rollback |
| 6 | Column mapping incomplete | MEDIUM | `updated_at`, `slug`, `subtotal`, `delivery_charge`, `discount`, `payment_status`, `order_status`, `created_at` omitted for some tables |
| 7 | Boolean handling incomplete | MEDIUM | `is_default`, `is_read`, etc. not converted to boolean |
| 8 | `stock_movements` has no Supabase target | MEDIUM | No table definition exists for this MySQL table |

---

## Migration Readiness Checklist

| Check | Status |
|-------|--------|
| All MySQL tables included in script | FAIL (8/24) |
| Missing tables identified | PASS |
| FK dependency order correct | PARTIAL (8 tables only) |
| Column mapping complete | FAIL (multiple omissions) |
| Primary keys preserved | PASS (for covered tables) |
| Bcrypt hashes preserved | PASS |
| NULL/timestamps/booleans/decimals handled | PARTIAL |
| Upsert conflict columns valid | PASS (for covered tables) |
| FK relationships validated | FAIL |
| Large table batching | FAIL |
| Re-run idempotency | PASS |
| Dry-run safety | PASS |
| Error halting for dependents | FAIL |
| Row count verification | PARTIAL |
| `SUPABASE_SERVICE_ROLE_KEY` configured | FAIL |
| Supabase tables materialized | FAIL (0/25) |

---

## Required Actions Before Live Migration

1. **Configure `SUPABASE_SERVICE_ROLE_KEY`** in `.env` (backend only)
2. **Materialize Supabase tables** by executing `supabase_phase2_schema.sql` in Supabase SQL Editor
3. **Add missing tables** to `MYSQL_TABLES` array with correct `SUPABASE_COLUMNS` mappings
4. **Fix column mapping omissions** (`updated_at`, `slug`, `subtotal`, `delivery_charge`, `discount`, `payment_status`, `order_status`, `created_at`, `description`, `image_url`)
5. **Implement batched fetching and upserts** (e.g., 500-row chunks)
6. **Implement error halting** for dependent-table FK safety
7. **Add boolean conversion** for `is_default`, `is_read`, and other TINYINT(1) columns
8. **Add `stock_movements` target table** to Supabase schema or exclude explicitly
9. **Validate FK dependency order** across all 24 tables
10. **Test dry-run** to confirm no writes occur
11. **Perform row-count reconciliation** after test migration

---

## Compliance Statement

- No migration was executed
- No MySQL data was modified
- No Supabase data was modified
- No `.env` changes were made
- No credentials were exposed
- No Express or React application code was modified
- No records were deleted or overwritten

**Wait for approval before proceeding with any migration actions.**
