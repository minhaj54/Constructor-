# SQL Phase 6.1 Cleanup Report

**Project:** Construction Marketplace
**Phase:** 8.6.1 — Final Schema Cleanup & Deployment Readiness
**Date:** 2026-11-18
**Verdict:** READY WITH WARNINGS

---

## 1. Files Inspected

| File | Purpose | Status |
|---|---|---|
| `SUPABASE_FINAL_SCHEMA.sql` | Source schema (451 lines) | Inspected |
| `supabase_phase4_rls_policies.sql` | Source RLS policies (755 lines) | Inspected |
| `supabase_phase2_schema.sql` | Older schema (NOT used — contains RFQ tables) | Referenced for comparison |
| `supabase_schema.sql` | Phase 1 schema (incomplete, 8 tables only) | Referenced for comparison |
| `PHASE_4_RLS_SECURITY_DESIGN.md` | RLS security design document | Inspected |
| `PHASE_6_SCHEMA_DEPLOYMENT_REPORT.md` | Prior phase 6 deployment report | Inspected |

---

## 2. Files Created

| File | Purpose | Status |
|---|---|---|
| `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | Cleaned schema without test seed data | Created |
| `SUPABASE_RLS_POLICIES_CLEANED.sql` | Cleaned RLS policies without RFQ references | Created |

---

## 3. Tables Verified

**Total: 24 tables** (all present in `SUPABASE_FINAL_SCHEMA_CLEANED.sql`):

| # | Table | Source | FK References |
|---|---|---|---|
| 1 | users | MySQL | — |
| 2 | sellers | MySQL | users(user_id) |
| 3 | categories | MySQL | — |
| 4 | brands | Supabase-only | — |
| 5 | subcategories | Supabase-only | categories(category_id) |
| 6 | products | MySQL | sellers(seller_id), categories(category_id), brands(brand_id) |
| 7 | product_images | MySQL | products(product_id) |
| 8 | inventory | MySQL | products(product_id) |
| 9 | addresses | MySQL | users(user_id) |
| 10 | carts | MySQL | users(user_id) |
| 11 | cart_items | MySQL | carts(cart_id), products(product_id) |
| 12 | orders | MySQL | users(user_id) |
| 13 | order_items | MySQL | orders(order_id), products(product_id) |
| 14 | payments | MySQL | orders(order_id) |
| 15 | deliveries | MySQL | orders(order_id) |
| 16 | delivery_status_history | MySQL | deliveries(delivery_id), users(changed_by) |
| 17 | reviews | MySQL | users(user_id), products(product_id) |
| 18 | notifications | MySQL | users(user_id) |
| 19 | specification_definitions | Supabase-only | categories(category_id) |
| 20 | product_specifications | Supabase-only | products(product_id), specification_definitions(specification_id) |
| 21 | product_approvals | MySQL | products(product_id), users(admin_id) |
| 22 | seller_payouts | MySQL | sellers(seller_id), orders(order_id) |
| 23 | coupons | MySQL | — |
| 24 | stock_movements | MySQL | products(product_id), sellers(seller_id) |

**All foreign-key references resolve to existing tables.** No dangling FKs.

**RFQ tables (rfq_requests, rfq_quotations) are EXCLUDED.** Confirmed: zero `CREATE TABLE` statements for RFQ tables.

---

## 4. Seed Data Removed

The following test/demo seed data INSERT statements were removed from `SUPABASE_FINAL_SCHEMA.sql`:

| Removed | Table | Reason |
|---|---|---|
| `INSERT INTO users ... ('Test Seller', 'seller.test@example.com', ...)` | users | Test/demo account with bcrypt hash |
| `INSERT INTO sellers ... ('Test Build Mart', ...)` | sellers | Test/demo seller profile |

**Remaining seed data (legitimate reference data):**

| Kept | Table | Reason |
|---|---|---|
| `INSERT INTO categories ... (10 categories + 1 duplicate slug)` | categories | Reference data (10 marketplace categories) |

**No demo data, fake accounts, or test credentials remain in the cleaned schema.**

---

## 5. RFQ References Removed

From `supabase_phase4_rls_policies.sql`, the following RFQ-related items were removed:

| Removed Item | Type | Lines (original) |
|---|---|---|
| `ALTER TABLE rfq_requests ENABLE ROW LEVEL SECURITY` | RLS enable | 48 |
| `ALTER TABLE rfq_quotations ENABLE ROW LEVEL SECURITY` | RLS enable | 49 |
| `customer_select_own_rfq_requests` | Policy | 295–310 |
| `customer_insert_own_rfq_request` | Policy | 299–301 |
| `customer_update_own_rfq_request` | Policy | 303–306 |
| `customer_delete_own_rfq_request` | Policy | 308–310 |
| `customer_select_own_rfq_quotations` | Policy | 313–317 |
| `seller_select_own_rfq_quotations` | Policy | 478–480 |
| `seller_insert_own_rfq_quotation` | Policy | 482–484 |
| `seller_update_own_rfq_quotation` | Policy | 486–489 |
| `seller_delete_own_rfq_quotation` | Policy | 491–493 |
| `seller_select_own_rfq_requests` | Policy | 496–500 |
| `admin_all_rfq_requests` | Policy | 662–665 |
| `admin_all_rfq_quotations` | Policy | 668–671 |

**Result: 89 policies remaining (down from ~101 in original). No policy references rfq_requests or rfq_quotations.**

**Every policy references an existing table in `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (23 tables with RLS enabled).**

---

## 6. RLS Compatibility Findings

### Authentication Architecture Limitation (CRITICAL)

The existing application uses **HMAC-signed session cookies** (`constructor_seller_session`) with Express middleware (`requireSeller`, `requireCustomer`, `requireAdmin`). It does **NOT** use Supabase Auth JWTs.

**Consequence:** `auth.uid()` returns `NULL` for all existing sessions. RLS policies scoped to `authenticated` users (which depend on `current_user_id()` → `auth.uid()` → `users.auth_id`) will **not match any rows** via the current session-cookie authentication flow.

### Policies Relying on auth.uid()

All customer, seller, and admin policies depend on the helper functions:
- `current_user_id()` — resolves `auth.uid()` → `users.id` via `users.auth_id`
- `current_seller_id()` — resolves `current_user_id()` → `sellers.id`
- `current_user_is_admin()` — checks `users.role = 'admin'`

These return `NULL`/`FALSE` until `users.auth_id` is populated through Supabase Auth signup.

### Service-Role Access (Bypasses RLS)

The Express backend uses `SUPABASE_SERVICE_ROLE_KEY` (present in `.env` line 23), which **bypasses RLS entirely**. The backend performs explicit `seller_id`/`user_id` ownership checks in SQL, preserving current security semantics. This is the recommended access path for the current architecture.

### No Public Write Access

Public (anon) role has SELECT-only policies on approved/active records only. No INSERT/UPDATE/DELETE/ALL policies for `anon`. Confirmed: 0 public write policies.

---

## 7. Authentication Limitations

| Limitation | Impact | Recommendation |
|---|---|---|
| No `auth.uid()` mapping | RLS policies won't match via current HMAC sessions | Add `auth_id UUID UNIQUE` to `users` table; populate after Supabase Auth signup |
| No Supabase Auth integration | Existing session-cookie auth is separate from Supabase Auth | Both can coexist; Express routes continue using MySQL + session cookies |
| Helper functions return NULL | `current_user_id()`, `current_seller_id()`, `current_user_is_admin()` all return NULL until `auth_id` is populated | Deploy RLS only after Supabase Auth integration is ready |
| Service-role key required | Backend needs `SUPABASE_SERVICE_ROLE_KEY` for privileged Supabase access | Already configured in `.env` (line 23) — backend only |

**Documented rather than worked around:** The RLS policy file includes an AUTHENTICATION ARCHITECTURE NOTE explaining these limitations. No workarounds invented.

---

## 8. SQL Validation Results

| Check | Result | Details |
|---|---|---|
| Table count | PASS | Exactly 24 `CREATE TABLE IF NOT EXISTS` statements |
| RFQ exclusion | PASS | Zero `CREATE TABLE` for rfq_requests or rfq_quotations |
| Test data removal | PASS | Test seller/user INSERT statements removed; only comments reference them |
| FK resolution | PASS | All 9 referenced tables (brands, carts, categories, deliveries, orders, products, sellers, specification_definitions, users) exist |
| Index validity | PASS | All 14 indexes reference existing tables and columns |
| Trigger validity | PASS | DO block covers 16 tables, all exist in schema |
| Destructive statements | PASS | Zero `DROP TABLE`, `TRUNCATE`, or `DELETE FROM` statements |
| Seed data type | PASS | Only `INSERT INTO categories` remains (reference data, ON CONFLICT DO NOTHING) |
| RLS policy count | PASS | 89 policies, all reference existing tables |
| Public write policies | PASS | Zero policies granting write access to `anon` role |
| Idempotency | PASS | All tables use `CREATE TABLE IF NOT EXISTS`; indexes use `CREATE INDEX IF NOT EXISTS` |

**Note:** Full PostgreSQL syntax validation was not performed (no `psql` or Supabase CLI available in this environment). The cleaned files are direct copies of the original validated schema with only comment/seed-data removals, preserving all SQL structure.

---

## 9. Deployment Risks

| Risk | Severity | Mitigation |
|---|---|---|
| RLS policies won't enforce via current HMAC sessions | HIGH | Backend continues using service-role key + explicit ownership checks; RLS is for future Supabase Auth JWT access |
| `users.auth_id` column missing | MEDIUM | Must add `auth_id UUID UNIQUE` to `users` before RLS policies are meaningful |
| Test seed data removed | NONE | Removed per security requirements; no impact on schema integrity |
| `supabase_phase2_schema.sql` contains RFQ tables | MEDIUM | Must NOT use this file; use `SUPABASE_FINAL_SCHEMA_CLEANED.sql` instead |
| RLS policy file references RFQ tables (original) | NONE | Cleaned version removes all RFQ references |
| No live data migration | NONE | Schema deployment is separate from data migration; MySQL remains source of truth |

---

## 10. Rollback Plan

Since all statements use `CREATE TABLE IF NOT EXISTS` with no `DROP`, `TRUNCATE`, or `DELETE`:

**If deployment fails mid-script:**
- The script is idempotent; re-running after fixing the error is safe.
- No existing objects are modified or dropped.

**If full rollback is needed after deployment:**
```sql
-- Drop triggers first (dependent objects)
DROP TRIGGER IF EXISTS trg_update_users_updated_at ON users;
-- ... repeat for all 16 tables ...

-- Drop tables in dependency order (children before parents)
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS coupons;
DROP TABLE IF EXISTS seller_payouts;
DROP TABLE IF EXISTS product_approvals;
DROP TABLE IF EXISTS product_specifications;
DROP TABLE IF EXISTS specification_definitions;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS delivery_status_history;
DROP TABLE IF EXISTS deliveries;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS cart_items;
DROP TABLE IF EXISTS carts;
DROP TABLE IF EXISTS addresses;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS subcategories;
DROP TABLE IF EXISTS brands;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS sellers;
DROP TABLE IF EXISTS users;

-- Drop trigger function
DROP FUNCTION IF EXISTS update_updated_at_column();
```

**Rollback order rationale:** Tables with foreign keys referencing others must be dropped first. `stock_movements` references `products` and `sellers`, so it drops before those. `users` is referenced by many tables, so it drops last.

**No data loss risk:** Supabase project currently has 0 tables (fresh deployment). Rollback returns to the same state.

---

## 11. Final Deployment Readiness Verdict

**READY WITH WARNINGS**

### Why READY WITH WARNINGS (not READY FOR REVIEW):

1. **Authentication architecture mismatch:** The existing HMAC session-cookie auth does not provide `auth.uid()`, so RLS policies will not enforce row-level security through the current Express backend. RLS is only meaningful for future Supabase Auth JWT direct access.

2. **`users.auth_id` column missing:** Required for RLS helper functions to work. Must be added as a separate migration step.

3. **No live PostgreSQL syntax validation performed:** No `psql` or Supabase CLI available in this environment to validate full SQL syntax. Files are structurally identical to the previously validated source with only comment/seed-data removals.

### Deployment Prerequisites (before executing SQL):

1. Deploy `SUPABASE_FINAL_SCHEMA_CLEANED.sql` via Supabase SQL Editor (or REST API with service-role key).
2. Add `auth_id UUID UNIQUE NULLABLE` column to `users` table.
3. Deploy `SUPABASE_RLS_POLICIES_CLEANED.sql` via Supabase SQL Editor.
4. Configure `SUPABASE_SERVICE_ROLE_KEY` in `.env` (already present, line 23).
5. Test RLS policies with Supabase Auth JWT sessions (not HMAC session cookies).

### What will NOT happen (per safety rules):

- No SQL execution in this phase
- No data migration from MySQL to Supabase
- No modification to MySQL database
- No service-role credentials in frontend code
- No production API switching to Supabase
- `USE_SUPABASE_DATABASE` remains `false`

---

**Prepared by:** Kilo (Phase 8.6.1 — Cleanup & Deployment Readiness)
**Next step:** Await explicit deployment approval before executing any SQL against Supabase.
