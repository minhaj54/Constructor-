# PRIORITY 3 – Schema Deployment Readiness Report

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 3 – Final Supabase PostgreSQL Schema Deployment Package (READ-ONLY validation/preparation)  
**Date:** 2026-11-18  
**Scope:** Source verification, schema/RLS/integrity review, migration safety classification, and deployment documentation. **No SQL executed. No MySQL/Supabase modified. No credentials exposed.**

---

## 1. Dependency Check (Task 1 prerequisite)

| Dependency | Required | Status | Evidence |
|---|---|---|---|
| Priority 1 original SQL recovery report | Yes | **FOUND** | `PRIORITY_1_ORIGINAL_SQL_RECOVERY_REPORT.md` (identifies `SUPABASE_FINAL_SCHEMA_CLEANED.sql` as authoritative, 24 tables, cleaned/idempotent, RFQ excluded, test seed removed) |
| Priority 2 RLS security audit report | Yes | **FOUND** | `PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md` (audits `SUPABASE_RLS_POLICIES_CLEANED.sql`; findings include `stock_movements` missing RLS and `auth.uid()`/HMAC session incompatibility) |
| Required source files referenced by reports | Yes | **FOUND (key files present)** | `SUPABASE_FINAL_SCHEMA.sql`, `SUPABASE_FINAL_SCHEMA_CLEANED.sql`, `SUPABASE_RLS_POLICIES_CLEANED.sql`, `supabase_phase4_rls_policies.sql`, `supabase_phase2_schema.sql`, `supabase_schema.sql`, migration script `scripts/migrate-mysql-to-supabase.js`, prior reports (e.g. `PHASE_1_SCHEMA_AUDIT.md`, `PHASE_4_RLS_SECURITY_DESIGN.md`, `SUPABASE_SCHEMA_READINESS_REPORT.md`, `PHASE_6_SCHEMA_DEPLOYMENT_REPORT.md`, `SQL_PHASE_6_1_CLEANUP_REPORT.md`) |

**Missing dependencies:** None identified for this phase. Affected checks are **not blocked** due to missing Priority 1/2 artifacts. (Note: `PHASE_8_1_BACKEND_AUDIT_REPORT.md` is empty in repo but is not a listed dependency for Priority 3.)

---

## 2. Task 1 – Source Verification

### 2.1 Inspected artifacts

| Artifact | Inspection result |
|---|---|
| `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | 24 `CREATE TABLE IF NOT EXISTS` statements; 30 FK references (all to tables defined in file); 14 indexes; `update_updated_at_column()` function; DO block recreates `updated_at` triggers for 16 tables; single seed block inserts 11 category rows with `ON CONFLICT (slug) DO NOTHING`. RFQ table definitions absent (comment notes exclusion). Test seller/user seed removed (comments note removal). |
| `SUPABASE_FINAL_SCHEMA.sql` | Same 24-table structure but **includes test seed data** (`seller.test@example.com` / `Test Build Mart`) and lacks cleaned summary/commentary; **not recommended** over cleaned file. |
| `SUPABASE_RLS_POLICIES_CLEANED.sql` | Enables RLS on 23 tables; 89 `CREATE POLICY` statements; no anon/public write policies; RFQ table/policy references absent (comment notes removal). RLS helper functions depend on `auth.uid()`/`users.auth_id`. |
| `supabase_phase4_rls_policies.sql` | Legacy/original RLS draft; **contains RFQ references/policies** (per prior cleanup reports) — not deployment candidate. |
| `supabase_schema.sql`, `supabase_phase2_schema.sql` | Legacy/incomplete or superseded drafts (fewer/different coverage; phase 2 historically included RFQ in some contexts) — not authoritative. |
| `scripts/migrate-mysql-to-supabase.js` | Existing migration tooling present (read/inspected at high level); data migration out of scope for this validation. |
| Prior reports | Confirm evolution and known issues (empty live Supabase in older audits, cleanup performed in 6.1, RLS/auth limitations documented). |

### 2.2 Authoritative schema source

- **Identified authoritative schema source:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (as designated by Priority 1 and consistent with cleanup/readiness reports).
- **RLS companion source:** `SUPABASE_RLS_POLICIES_CLEANED.sql` (design/audit source per Priority 2), with documented security/auth caveats.
- **Trust note:** Reconstructed/generated drafts (`supabase_schema.sql`, `supabase_phase2_schema.sql`) are **not** treated as authoritative. `SUPABASE_FINAL_SCHEMA.sql` is superseded by the cleaned variant due to included test seed data. Live Supabase materialization was **not** verified in this read-only phase (no execution/connection changes made).

**Conclusion (Task 1):** Authoritative deployment candidate for schema objects is identified as `SUPABASE_FINAL_SCHEMA_CLEANED.sql`, pending human review/approval and environment validation. RLS candidate identified but carries blockers/warnings (see Tasks 6, 7).

---

## 3. Task 2 – Table Verification

**Expected architecture (treated as expectation, not assumed fact):** 20 MySQL-mapped + 4 Supabase-only = 24 tables.

| Check | Result | Notes |
|---|---|---|
| Table names/count | **PASS** | 24 tables verified in `SUPABASE_FINAL_SCHEMA_CLEANED.sql`: `users,sellers,categories,brands,subcategories,products,product_images,inventory,addresses,carts,cart_items,orders,order_items,payments,deliveries,delivery_status_history,reviews,notifications,specification_definitions,product_specifications,product_approvals,seller_payouts,coupons,stock_movements`. |
| Columns & data types | **PASS (source-verified)** | Defined per table (SERIAL/BIGSERIAL ids, VARCHAR/TEXT/INT/BOOLEAN/NUMERIC/TIMESTAMPTZ/UUID as specified). Not cross-checked against live MySQL/Postgres DDL execution. |
| Primary keys & identity/sequence | **PASS** | Every table defines PK on `id` (`SERIAL` for 23 tables, `BIGSERIAL` for `stock_movements`) providing sequence-backed identity semantics. |
| Foreign keys | **PASS** | 30 FK references found; all `REFERENCES <table>(<col>)` targets exist in the schema. Actions include `ON DELETE CASCADE/RESTRICT/SET NULL` or unspecified where defined. |
| Unique constraints | **PASS** | Present where defined (e.g. `users.email/auth_id`, `sellers.user_id`, `categories.slug`, `products.slug/sku`, `inventory.product_id`, `orders.order_number`, `payments.transaction_id`, `cart_items(cart_id,product_id)`, `reviews(user_id,product_id)`, `coupons.coupon_code`, subcategory/spec composites, etc.). |
| CHECK constraints | **PASS** | Present for role/status/enums/ranges/types (e.g. roles, statuses, rating 1-5, movement/payment/order/delivery types). |
| NOT NULL constraints | **PASS** | Applied to required identifiers, ownership refs, amounts, and key fields per definitions. |
| Default values | **PASS** | Defined where applicable (timestamps `CURRENT_TIMESTAMP`, statuses, quantities, booleans, numeric defaults). |
| Timestamp types | **PASS** | `TIMESTAMPTZ` used for created/updated/paid/event timestamps as defined. |
| Resolved gaps (per P1) | **PASS** | `users.auth_id`, `categories.description/image_url`, `payments.transaction_id UNIQUE`, `coupons.maximum_discount/start_date`, `stock_movements` table present. |

**Observations (non-blocking to schema presence, integrity-relevant):** `products.subcategory_id` is nullable with no FK/compound FK to `subcategories` (or `categories`) enforced; could allow orphaned/invalid subcategory linkage if populated incorrectly. Tables without `updated_at` trigger coverage are consistent with their columns but worth noting (see Task 4).

---

## 4. Task 3 – Relationship Verification

| Check | Result | Notes |
|---|---|---|
| Every FK references existing table/column (in schema) | **PASS** | All 30 FK targets resolve to defined tables/PK columns as specified. |
| FK delete/update actions correct | **PASS (as defined)** | `CASCADE` used for dependent child records (e.g. seller/user/product/order hierarchies, images, cart items); `RESTRICT` for `subcategories->categories`, `products.brand_id`, and `stock_movements` refs (prevents deleting referenced records with history); `SET NULL` for `product_specifications.specification_id`. `orders.user_id`, `order_items.product_id`, `reviews.user_id`, `delivery_status_history.changed_by`, `product_approvals.admin_id`, `seller_payouts.seller_id/order_id` have no explicit ON DELETE action (PostgreSQL default NO ACTION) — preserves records but may block parent deletes; consistent with defined schema. |
| No orphaned/invalid references introduced | **PASS (static)** | No dangling FK targets. Risk: `products.subcategory_id` lacks FK constraint. |
| Seller/product/inventory/order ownership preserved | **PASS** | `products.seller_id -> sellers`, `inventory` unique per product, `stock_movements` includes `seller_id`+`product_id`, `order_items` link orders/products, `seller_payouts` seller-scoped. |
| Common customer-facing product pricing unchanged/preserved | **PASS** | `products.price`, `discount_price`, `mrp`, `effective_price` present. |
| Seller-specific inventory and payouts separate | **PASS** | `inventory` per product; `stock_movements` records seller/product movements; `seller_payouts` separate financial table per seller/order. |

---

## 5. Task 4 – Indexes and Triggers

| Check | Result | Notes |
|---|---|---|
| Indexes reference valid columns | **PASS** | 14 indexes verified: product/category/seller/status, order/user, order_items/order, payments/order, deliveries/order, reviews/product, notifications/user, stock_movements(product,created_at)/(seller,created_at), inventory/product, product_images/product, cart_items/cart and /product. |
| No unintended duplicate indexes | **PASS** | No duplicate index names or identical definitions observed. (Additional implicit indexes from UNIQUE/PK exist by PostgreSQL behavior; not duplicates of named secondary indexes.) |
| Trigger functions exist | **PASS** | `update_updated_at_column()` defined (`CREATE OR REPLACE FUNCTION ... RETURNS TRIGGER`). |
| Triggers reference valid tables | **PASS** | DO block creates `trg_update_<table>_updated_at` for 16 existing tables: `users,sellers,categories,brands,subcategories,products,inventory,orders,deliveries,reviews,specification_definitions,product_specifications,seller_payouts,coupons,carts,addresses`. |
| `updated_at` behavior preserved | **PASS** | BEFORE UPDATE trigger sets `NEW.updated_at = CURRENT_TIMESTAMP` for covered tables. |
| No trigger introduces unexpected/destructive behavior | **PASS** | Trigger only mutates `updated_at`; DO block issues `DROP TRIGGER IF EXISTS` before create (idempotent maintenance) — no data deletion. |

---

## 6. Task 5 – RFQ and Test Data Exclusion

| Check | Result | Notes |
|---|---|---|
| `rfq_requests` excluded | **PASS** | No `CREATE TABLE`/object definition in cleaned schema or cleaned RLS. |
| `rfq_quotations` excluded | **PASS** | No `CREATE TABLE`/object definition in cleaned schema or cleaned RLS. |
| No RFQ policies/references remain in deployment package | **PASS with note** | `SUPABASE_RLS_POLICIES_CLEANED.sql` contains no RFQ table names or RFQ policies (89 policies target non-RFQ tables). **Comment-only** text states RFQ policies/references removed (e.g. "RFQ TABLES: All policies referencing rfq_requests and rfq_quotations have... removed"); this is documentation, not an active SQL reference. `SUPABASE_FINAL_SCHEMA_CLEANED.sql` includes a comment noting RFQ exclusion. |
| Test seller seed data excluded | **PASS** | No `seller.test@example.com` / `Test Build Mart` insert statements in cleaned schema (comments document removal). Present in uncleaned `SUPABASE_FINAL_SCHEMA.sql` (excluded from recommended candidate). |
| No fake users/products/orders/payments introduced | **PASS** | Only category reference seed rows inserted (`ON CONFLICT DO NOTHING`). No user/product/order/payment seed records. |

---

## 7. Task 6 – RLS Integration (Priority 2 findings)

| Check | Result | Notes |
|---|---|---|
| RLS policy definitions match actual table names/columns (static) | **PASS with warnings** | 23 tables enabled; policies target tables present in cleaned schema. Helper functions/policies rely on `users.auth_id`, `sellers.user_id`, `products.seller_id`, order/cart/review ownership columns that exist in schema. Deep per-column semantic proof requires execution/testing (not performed). |
| HMAC authentication compatibility understood | **PASS (documented)** | Application currently uses HMAC-signed session cookies (not Supabase Auth JWT). Priority 2 and RLS file document this. |
| `auth.uid()` not assumed to work without verified identity mapping | **PASS (documented risk)** | RLS helpers `current_user_id()/current_seller_id()/current_user_is_admin()` depend on `auth.uid()` -> `users.auth_id` mapping. Without Supabase Auth integration and populated `auth_id`, authenticated RLS policies will not match via current HMAC flow (Priority 2 F2/HIGH). |
| Customer, seller, admin access rules documented | **PASS** | Defined in `SUPABASE_RLS_POLICIES_CLEANED.sql` and summarized in Priority 2 report. |
| Service-role access restricted to backend | **PASS (policy/design intent)** | RLS is for PostgREST/anon/authenticated contexts; service-role key bypasses RLS and must remain backend-only (no exposure found/made in this phase). |
| No unintended public write policies exist | **PASS** | 0 anon write policies found in cleaned RLS. |
| `stock_movements` RLS coverage | **WARNING / GAP** | `stock_movements` exists in schema but is **not** enabled for RLS and has **no policies** in cleaned RLS (Priority 2 F1/MEDIUM). Direct non-service-role access behavior depends on deployment defaults/context and must be explicitly addressed. |

**No replacement policies invented** for unresolved authentication/mapping issues.

---

## 8. Task 7 – Migration Safety

### 8.1 SQL safety scan (recommended candidate files)

| Pattern / concern | `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | `SUPABASE_RLS_POLICIES_CLEANED.sql` | Risk | Classification |
|---|---|---|---|---|
| `DROP TABLE` | Not found | Not found | Destructive table removal | **None detected** |
| `DROP COLUMN` | Not found | Not found | Destructive column removal | **None detected** |
| `TRUNCATE` | Not found | Not found | Destructive data wipe | **None detected** |
| `DELETE` (statement) | Not found | Not found | Destructive data removal | **None detected** |
| `CASCADE` | Present in FK `ON DELETE CASCADE` definitions and comments context | Not applicable as destructive DDL | Can propagate deletes when parent rows removed in future operations; appropriate for defined child relationships | **Medium (behavioral, by design)** |
| Unintended `ALTER` statements | No standalone `ALTER TABLE` data-altering statements; header mentions CREATE/ALTER/INDEX but actual content uses CREATE IF NOT EXISTS + DO trigger management (`DROP TRIGGER IF EXISTS` inside DO) | `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` (23 tables); `CREATE OR REPLACE FUNCTION` | RLS enablement/function replacement changes access behavior; trigger drops in DO are idempotent recreation | **Medium (RLS behavior change) / Low (idempotent trigger maintenance)** |
| Unintended data insertion | Single `INSERT INTO categories` (11 rows) with `ON CONFLICT (slug) DO NOTHING` | None | Reference seed only; idempotent | **Low** |
| Destructive replacement of existing objects | `CREATE OR REPLACE FUNCTION update_updated_at_column()`; DO block drops/recreates triggers for 16 tables | `CREATE OR REPLACE FUNCTION` for RLS helpers | Replaces function/trigger definitions (not table data) | **Low (idempotent object replacement)** |
| RFQ/test seed leakage | None in cleaned schema | None (comment-only RFQ mention) | Deployment of wrong file would reintroduce issues | **High if wrong file selected; Low for recommended candidates** |

### 8.2 Risk summary

| ID | Finding | Risk | Impact |
|---|---|---|---|
| R1 | `auth.uid()`/HMAC mismatch; `users.auth_id` mapping not established for current auth flow | **High** | RLS policies (if relied upon) will not enforce as intended for current sessions; can cause access denial or false security assumptions. |
| R2 | `stock_movements` lacks RLS enablement/policies in cleaned RLS package | **Medium** | Potentially broader access than intended for stock movement data in PostgREST contexts (service-role backend bypasses RLS). |
| R3 | `products.subcategory_id` not FK-constrained | **Low-Medium** | Possible data integrity drift if invalid IDs written by future operations/migrations. |
| R4 | FK defaults without explicit ON DELETE on some relations (`orders.user_id`, `reviews.user_id`, `order_items.product_id`, `seller_payouts` refs, etc.) | **Low** | May restrict future deletes or behave differently than expected; consistent with current schema definition. |
| R5 | No live PostgreSQL execution validation in this phase | **Medium** | Syntax/runtime compatibility in target Supabase environment not proven here. |
| R6 | Wrong-file deployment (uncleaned/legacy/RFQ-containing SQL) | **High** | Could insert test data or create RFQ artifacts/policies. Mitigated by using named candidates only. |

### 8.3 Prepared operational artifacts

- **Recommended SQL deployment order:** see `PRIORITY_3_DEPLOYMENT_ORDER.md`
- **Pre-deployment checklist:** see `PRIORITY_3_DEPLOYMENT_ORDER.md` §3
- **Backup requirements:** see `PRIORITY_3_DEPLOYMENT_ORDER.md` §4 and `PRIORITY_3_ROLLBACK_PLAN.md` §3
- **Rollback strategy:** see `PRIORITY_3_ROLLBACK_PLAN.md`
- **Post-deployment verification queries:** see `PRIORITY_3_DEPLOYMENT_ORDER.md` §5

---

## 9. Task 8 – Final Deployment Package Outputs

| Required output | Path | Status |
|---|---|---|
| Deployment readiness report | `PRIORITY_3_SCHEMA_DEPLOYMENT_READINESS_REPORT.md` | **Created** |
| Schema table inventory | `PRIORITY_3_SCHEMA_TABLE_INVENTORY.md` | **Created** |
| Deployment order | `PRIORITY_3_DEPLOYMENT_ORDER.md` | **Created** |
| Rollback plan | `PRIORITY_3_ROLLBACK_PLAN.md` | **Created** |

**Exact SQL deployment candidate (schema):** `SUPABASE_FINAL_SCHEMA_CLEANED.sql`  
**Companion RLS candidate (separate, blocked/warned):** `SUPABASE_RLS_POLICIES_CLEANED.sql`  

Deployment is **not authorized** by this report. Candidate files are identified for review only; no SQL executed.

---

## 10. Blockers

1. **RLS/authentication readiness (blocking RLS deployment):** RLS helper logic depends on `auth.uid()`/`users.auth_id` mapping while current application auth is HMAC session-cookie based (Priority 2 F2). `stock_movements` has no RLS enablement/policies in cleaned RLS despite existing in schema (Priority 2 F1). Public-write policies are absent, but effective protection/enforcement for intended Supabase access paths is unresolved.
2. **Target-environment execution proof (advisory):** no live Supabase PostgreSQL validation executed in this read-only phase (R5).

**Not blocked:** Priority 1/2 dependencies present; schema source identified; schema structural integrity checks pass on static inspection (24 tables, valid FKs/indexes/triggers, RFQ/test-seed excluded in cleaned candidate).

---

## 11. Final Verdict

**BLOCKED — RLS OR AUTHENTICATION ISSUES**

**Rationale:** The schema deployment candidate (`SUPABASE_FINAL_SCHEMA_CLEANED.sql`) is identified and passes static integrity/source checks (24 tables, FK/index/trigger consistency, RFQ and test/demo seed excluded), so this is not a schema-source or core schema-integrity block. However, the RLS deployment package (`SUPABASE_RLS_POLICIES_CLEANED.sql`) cannot be considered ready for safe deployment given (a) documented incompatibility between `auth.uid()`-based policies and the current HMAC session authentication/missing `users.auth_id` mapping (Priority 2 F2) and (b) missing RLS coverage for `stock_movements` (Priority 2 F1). Per phase requirements, these constitute unresolved RLS/authentication issues. **Recommendation:** treat schema-only deployment as *reviewable with warnings* only after independent approval and staging validation; do **not** deploy RLS (and do not enable `USE_SUPABASE_DATABASE` or switch APIs) until auth mapping and `stock_movements` coverage are resolved and verified.
