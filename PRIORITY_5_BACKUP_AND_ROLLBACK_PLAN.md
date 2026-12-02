# PRIORITY_5_BACKUP_AND_ROLLBACK_PLAN.md

**Project:** Construction Marketplace  
**Report:** Priority 5 — Backup and Rollback Plan  
**Date:** 2026-11-18  
**Status:** COMPLETE  

---

## 1. Purpose

Define backup and rollback strategy for MySQL → Supabase data migration. MySQL remains the production source of truth at all times. No MySQL changes are involved.

---

## 2. Backup Strategy

### 2.1 MySQL Backup (Source)

| Item | Detail |
|------|--------|
| Backup file | `backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql` exists |
| Backup verification | Verify backup is restorable before migration |
| Backup frequency | Pre-migration backup recommended |
| Backup scope | Full `construction_marketplace` database |
| Read-only during migration | MySQL is only read (SELECT queries); no writes |

**Verification command:**
```bash
# Verify MySQL is accessible and backup exists
ls -la backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql
```

### 2.2 Supabase Backup (Target)

| Item | Detail |
|------|--------|
| Target project | https://odnhclwebingjqgefogz.supabase.co |
| Current state | Tables exist (verified via dry-run) |
| Pre-migration state | Capture row counts per table before live migration |
| Backup method | Supabase platform backup or table-level data export |
| Do not delete/truncate | No DROP, TRUNCATE, or DELETE on target tables |

### 2.3 Migration Checkpoints

| Checkpoint | When | Action |
|------------|------|--------|
| Checkpoint 0 | Before migration | Record MySQL row counts and Supabase row counts |
| Checkpoint 1 | After each table | Verify row count match between MySQL and Supabase |
| Checkpoint 2 | After all tables | Full reconciliation report |
| Checkpoint 3 | Post-migration | Sequence synchronization (`setval`) |

---

## 3. Rollback Scenarios

### Scenario A: Migration not yet started
**State:** No data written to Supabase  
**Action:** Do not execute live migration  
**Impact:** Zero. Production continues on MySQL.

### Scenario B: Partial migration (some tables completed)
**State:** Some tables upserted to Supabase, migration interrupted  
**Action:**
1. Stop migration script
2. Record which tables completed successfully
3. Do NOT delete or truncate any target tables
4. Re-run migration — upsert with `onConflict` is idempotent; existing rows are updated, not duplicated
5. For failed tables, investigate error and re-run those tables only

**Impact:** Zero data loss. Upsert is idempotent. MySQL untouched.

### Scenario C: Full migration completed, issues found
**State:** All 30 rows migrated to Supabase  
**Action:**
1. Do NOT delete or truncate target tables (per restriction)
2. Keep Supabase data as-is (additive, non-destructive to MySQL)
3. Continue using MySQL as production source (`USE_SUPABASE_DATABASE=false`)
4. Investigate and fix issues; re-run migration if needed (upsert is idempotent)

**Impact:** Zero. Supabase is not production source of truth.

### Scenario D: FK constraint failure during migration
**State:** A child table insert fails due to missing parent  
**Action:**
1. Migration script halts the failed table and all dependent tables
2. Parent table data is already in Supabase
3. Fix the data issue (e.g., orphaned product_images.id=2 → product_id=5)
4. Re-run migration for failed tables only

---

## 4. Rollback Execution (If Required)

**Important:** Per restrictions, do NOT delete or truncate any target tables. Rollback means:

1. Stop the migration script
2. Continue using MySQL as production source of truth
3. `USE_SUPABASE_DATABASE` remains `false`
4. No production APIs are switched to Supabase
5. Supabase data remains as a non-production copy

If Supabase data must be removed entirely (not recommended per restrictions):

```sql
-- Execute in reverse dependency order
DROP TABLE IF EXISTS delivery_status_history CASCADE;
DROP TABLE IF EXISTS product_approvals CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS reviews CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS product_images CASCADE;
DROP TABLE IF EXISTS stock_movements CASCADE;
DROP TABLE IF EXISTS seller_payouts CASCADE;
DROP TABLE IF EXISTS deliveries CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS carts CASCADE;
DROP TABLE IF EXISTS addresses CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS product_images CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS subcategories CASCADE;
DROP TABLE IF EXISTS brands CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS sellers CASCADE;
DROP TABLE IF EXISTS users CASCADE;
```

**Note:** `CASCADE` drops dependent objects (indexes, triggers, constraints) automatically.

---

## 5. ID and Foreign Key Reconciliation

### 5.1 ID Preservation

| Table | MySQL ID Type | Supabase ID Type | Preservation Method |
|-------|--------------|-----------------|---------------------|
| All tables | INT/SERIAL | INT/SERIAL | Explicit `id` values upserted |
| stock_movements | BIGINT | BIGSERIAL | Explicit `id` values upserted |

### 5.2 Sequence Synchronization

After live migration, run for each table:

```sql
SELECT setval(pg_get_serial_sequence('table_name', 'id'), COALESCE(MAX(id), 1), true)
FROM table_name;
```

Tables requiring sequence sync: users, categories, coupons, sellers, addresses, carts, notifications, orders, products, stock_movements, payments, deliveries, seller_payouts, product_images, inventory, cart_items, reviews, order_items, product_approvals, delivery_status_history.

### 5.3 Foreign Key Validation

After migration, verify all FK relationships:

```sql
-- Example: verify sellers.user_id references existing users
SELECT s.* FROM sellers s LEFT JOIN users u ON s.user_id = u.id WHERE u.id IS NULL;
```

Run similar checks for all 22 FK relationships.

---

## 6. Recovery Procedure (Migration Stops Midway)

| Step | Action |
|------|--------|
| 1 | Migration script stops automatically on error |
| 2 | Failed table and all dependents are halted |
| 3 | Completed tables remain in Supabase (idempotent upsert) |
| 4 | Investigate error from migration output |
| 5 | Fix data issue in MySQL if needed |
| 6 | Re-run migration: `node scripts/migrate-mysql-to-supabase.js` |
| 7 | Previously completed tables are upserted again (no duplicates) |
| 8 | Failed tables are retried |
| 9 | Verify row counts match after completion |

---

## 7. Restrictions Compliance

| Restriction | Compliance |
|-------------|------------|
| Do not modify MySQL | PASS — Migration uses read-only SELECT |
| Do not perform live migration | PASS — Dry-run only; live requires explicit approval |
| Do not delete existing data | PASS — No DELETE/TRUNCATE/DROP on any table |
| Do not execute destructive SQL | PASS — No destructive operations |
| Do not migrate RFQ tables | PASS — rfq_requests, rfq_quotations excluded |
| Do not insert fake/test data | PASS — All data from MySQL only |
| Do not expose credentials | PASS — No credentials logged |
| Do not enable USE_SUPABASE_DATABASE | PASS — Flag remains false |
| Do not switch production APIs | PASS — MySQL remains production source |

---

## 8. Conclusion

Backup and rollback plan is complete. MySQL backup exists. Supabase is accessible. Upsert is idempotent. No target tables will be deleted or truncated. MySQL remains the production source of truth. Rollback means stopping migration and continuing on MySQL.

---

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE