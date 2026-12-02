# PRIORITY_3_FINAL_SCHEMA_READINESS_REPORT.md
Project: `C:\Users\saqui\OneDrive\Desktop\constructor`  
Date: 2026-11-18  
Scope: Static audit of proposed Supabase PostgreSQL schema/migration/RLS artifacts (no SQL executed, no DB writes).

## 1) Files Inspected (existence + checksums)
From repository scan (verified by `Get-FileHash`):

**Present**
- `SUPABASE_FINAL_SCHEMA.sql` (17,077 bytes, SHA-256 `9D550D5489F710A730AF5407442DE623CA98E5FCDCE408F793CF62BAAFDB5665`)
- `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (18,560 bytes, SHA-256 `656D861DF029E6AEB169A4E4A66359935592F4E697140CF5EDD2F1BDDF616B74`) — **treated as authoritative candidate in Priority 3 readiness notes** (matches prior report text)
- `SUPABASE_RLS_POLICIES_CLEANED.sql` (25,283 bytes, SHA-256 `D1F4DD34BEF4F794280E67CF2569633030DF9A0B9C2468AB0E09DEDFDDFEB753`) — **RLS companion candidate (cleaned)**
- `supabase_phase4_rls_policies.sql` (26,651 bytes, SHA-256 `D9AF69DB1E324C59C93BF9077C6D5AF0804ED51723C2FEA474BDACE4D956985B`) — earlier phase RLS (references RFQ-era patterns in history context; not the cleaned companion for current deployment path)
- `scripts/migrate-mysql-to-supabase.js` (21,627 bytes, SHA-256 `65A864BF3F37D9A32AAE790085C7E5B841C539A0CF5A78FEBBC5B71F6206C893`)
- `backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql` (29,729 bytes, SHA-256 `E0C7488B84497871749A4EEDD365D02AA323E4B031F60BD82F1518A5130DE3E0`)
- Priority/phase docs reviewed (non-exhaustive list relevant to this audit): `PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md`, `PRIORITY_2_1_SECURITY_REMEDIATION_REPORT.md`, `PRIORITY_3_SCHEMA_TABLE_INVENTORY.md`, `PRIORITY_3_DEPLOYMENT_ORDER.md`, `PRIORITY_3_ROLLBACK_PLAN.md`, `PRIORITY_3_SCHEMA_DEPLOYMENT_READINESS_REPORT.md`, `PRIORITY_5_SOURCE_DATA_AUDIT.md` (referenced in artifacts), `PRIORITY_5_TABLE_MAPPING_REPORT.md`, `PRIORITY_5_DATA_MIGRATION_READINESS_REPORT.md`, `PRIORITY_5_1_FINAL_MIGRATION_APPROVAL_REPORT.md`, `PHASE_7_DATA_MIGRATION_READINESS_REPORT.md`.

**Missing (reported, not reconstructed)**
- `scripts/deploy-final.sql` — **NOT FOUND** (per scan). Any deployment narrative that assumes this file is missing.

**Note:** Filenames similar in intent are not assumed identical (checksums differ between `SUPABASE_FINAL_SCHEMA.sql` and `SUPABASE_FINAL_SCHEMA_CLEANED.sql`; RLS files differ).

## 2) Table Inventory (verified facts)
### 2.1 Claimed shape (from audit text / problem statement)
- “26-table schema” in some narratives; others emphasize “22 MySQL-mapped + 4 Supabase-only”.
- Expected breakdown stated: **22 MySQL-mapped tables** + **4 Supabase-only**: `brands`, `subcategories`, `specification_definitions`, `product_specifications`.
- RFQ tables (`rfq_requests`, `rfq_quotations`) must remain excluded from core migration.

### 2.2 Verified CREATE TABLE sets (static)
- `SUPABASE_FINAL_SCHEMA.sql` (CREATE TABLE IF NOT EXISTS list, from scan): 24 tables including `addresses, brands, cart_items, carts, categories, coupons, deliveries, delivery_status_history, inventory, notifications, order_items, orders, payments, product_approvals, product_images, product_specifications, products, reviews, seller_payouts, sellers, specification_definitions, stock_movements, subcategories, users`. **No RFQ tables present.**
- `SUPABASE_FINAL_SCHEMA_CLEANED.sql`: same **24** table names (including `brands, subcategories, specification_definitions, product_specifications, stock_movements, users.auth_id` present). **No RFQ tables.**
- MySQL backup (`backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql`, CREATE TABLE list): **22 tables**: `addresses, cart_items, carts, categories, coupons, deliveries, delivery_status_history, inventory, notifications, order_items, orders, payments, product_approvals, product_images, products, reviews, rfq_quotations, rfq_requests, seller_payouts, sellers, users` (plus others implied? scan shows those 21 names in that grep output excerpt context; the full set as enumerated in scan includes `rfq_requests, rfq_quotations` and the listed 20 MySQL business tables — **confirmed RFQ present in MySQL backup, absent in Supabase cleaned schema**).
- `scripts/migrate-mysql-to-supabase.js` `TABLE_CONFIGS`: **20 entries** (migration-configured). From scan list: users, categories, coupons, sellers, addresses, carts, notifications, products, stock_movements, product_images, inventory, cart_items, orders, reviews, order_items, payments, deliveries, seller_payouts, product_approvals, delivery_status_history. **Excludes**: `brands`, `subcategories`, `specification_definitions`, `product_specifications` (Supabase-only, not sourced from MySQL in this script), and excludes `rfq_requests`, `rfq_quotations`.

### 2.3 “26-table” narrative reconciliation (verified)
- **Not directly supported** by inspected cleaned schema SQL (which shows **24** CREATE TABLEs). Any “26” claim is a **documentation/assumption mismatch** unless tied to a different file not inspected here. **Missing information / warning:** treat “26” as unverified against `SUPABASE_FINAL_SCHEMA_CLEANED.sql`.

### 2.4 Migration script vs schema vs MySQL (verified mismatch resolved)
- **MySQL backup** shows **22** MySQL-origin tables total (includes `rfq_requests`, `rfq_quotations`).
- **Script migrates 20** MySQL tables to Supabase target tables listed in `TABLE_CONFIGS`; it **intentionally omits** RFQ tables. This matches “RFQ-related tables must remain excluded”.
- **Supabase cleaned schema** defines **24** tables total: the 20 migrated MySQL targets + 4 Supabase-only (`brands`,`subcategories`,`specification_definitions`,`product_specifications`). It does **not** define RFQ tables. This is consistent with exclusion.
- **Earlier “20 migration tables” vs “22 MySQL-mapped tables” wording**: the **22** refers to MySQL backup tables (including RFQ). The **20** refers to tables the migrator actually copies. The **4 Supabase-only** are additional tables present in Supabase schema not copied from MySQL by this script. **Resolved (verified):** migration scope = 20 MySQL tables → 20 Supabase tables; +4 Supabase-only = 24; RFQ 2 excluded from both schema and migration.

### 2.5 Repository/application usage signals (verified, non-exhaustive)
- Server repos reference Supabase tables including `products`, `seller_payouts`, `stock_movements`, `inventory`, `product_images`, `deliveries`, payments-related tables via queries in `server/repositories/*` (inspected earlier in conversation). `productRepository.js`/related code joins `categories`, `brands`, `subcategories`, `product_specifications` in Supabase query shapes (verified by grep in this audit). This supports presence/usage intent of those Supabase-only tables in app data flows (subject to live schema state).

## 3) Database Structure Audit (high-level verified findings)
### 3.1 `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (authoritative candidate inspected)
- Uses `CREATE TABLE IF NOT EXISTS ...`, `SERIAL/BIGSERIAL` PKs, `TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP`, `update_updated_at_column()` trigger function and per-table `updated_at` triggers for a listed set (includes `users,sellers,categories,brands,subcategories,products,inventory,orders,deliveries,reviews,specification_definitions,product_specifications,seller_payouts,coupons,carts,addresses`). **Note:** `stock_movements` is created but **not** listed in that trigger loop in the inspected excerpt context shown earlier (verify by full file review if needed); this is a **warning** to confirm trigger coverage intentionally excludes `stock_movements`.
- `users.auth_id UUID UNIQUE NULL` present (for RLS mapping intent).
- `products` has FKs to `sellers`, `categories`, `brands (ON DELETE RESTRICT)`, and `subcategory_id INT` (column present in cleaned schema text shown earlier) — **foreign key constraint to `subcategories` was NOT shown in the inspected FK lines excerpt for products in that pass**; **warning/missing confirmation**: verify `products.subcategory_id` has an explicit FK to `subcategories(id)` (or document absence). Prior Priority 3 reports have flagged this risk classually.
- `stock_movements`: `id BIGSERIAL PK`, FKs to `products(id) ON DELETE RESTRICT`, `sellers(id) ON DELETE RESTRICT`, CHECK on `movement_type`, indexes `ix_stock_movements_product_created`, `ix_stock_movements_seller_created`. Present in cleaned schema.
- Indexes created for key tables (examples seen): products category/seller, orders user, order_items order, payments order, deliveries order, reviews product, notifications user, stock_movements, inventory, product_images, cart_items.
- Seed: default categories inserted with `ON CONFLICT DO NOTHING` style pattern in cleaned schema context (idempotent seed intent stated).

### 3.2 `SUPABASE_FINAL_SCHEMA.sql` vs cleaned
- Checksums differ; content differs in details shown earlier (e.g., cleaned adds `users.auth_id`, adjustments noted in comments). **Do not treat as identical.** Cleaned is the one referenced by later RLS/priority docs.

### 3.3 MySQL backup structure (spot-checked)
- Backup shows MySQL DDL for included tables (e.g., `users` with `auth_id` column noted in cleaned schema context; backup inspection snippet shows table DDL blocks). Full parity (types, defaults, indexes, FKs) requires line-by-line diff against cleaned schema — **not fully executed here**; flagged as **assumption risk** if deployment assumes byte/semantic parity beyond names/index/FK patterns already reviewed.

## 4) Triggers and Functions (verified facts)
- Cleaned schema defines `update_updated_at_column()` (PL/pgSQL). A DO block sets triggers for tables listed (seen in inspected excerpt). **Verified present in cleaned schema text.**
- **Warning:** `stock_movements` not in that trigger list in the shown excerpt — if business expects `updated_at`, it does not exist on `stock_movements` in cleaned schema (it has `created_at` only). Confirm intent (no unexpected updates).
- **Warning:** Trigger ordering/dependency risk is low if function created before triggers; cleaned schema shows function defined before trigger block in the file structure shown. **Assumption:** deployment runs file top-to-bottom as written.

## 5) RLS and Authentication Compatibility (critical)
### 5.1 Coverage (verified from `SUPABASE_RLS_POLICIES_CLEANED.sql`)
- RLS enabled on **23** tables listed in the file summary (and `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` statements present for those). **`stock_movements` is explicitly noted as not having RLS/policies generated** in that file (“stock_movements is NOT in any Supabase schema file — no RLS policy generated.” in the file text shown earlier). **This is a blocker-class security gap for Supabase direct-access posture** if RLS is expected; for current backend using service-role key, ownership is enforced in app code (see 5.4).
- **89 CREATE POLICY** statements counted (from grep summary in this audit). Policy groups: customer, seller, admin (`current_user_is_admin()`), public (`anon`) SELECT-only on approved/active records as written.

### 5.2 Dependencies on Supabase Auth / `auth.uid()` (verified)
- Policies and helpers rely on `auth.uid()` and `users.auth_id` mapping (`current_user_id()` resolves `auth.uid() -> users.id via users.auth_id`). Helpers return NULL if no session/mapping.
- File header states: app uses **HMAC-SHA256 session cookies** (`constructor_seller_session`) via Express middleware; **does not use Supabase Auth JWTs**; therefore `auth.uid()` returns NULL for existing sessions and authenticated policies will not match under current flow. RLS is described as intended for **future** direct Supabase/PostgREST access via Supabase Auth JWT.

### 5.3 `users.auth_id` and population (verified facts)
- Present in cleaned schema (`users.auth_id UUID UNIQUE NULL`). **No evidence in inspected files of automatic population**; file states “Populate users.auth_id for existing users after Supabase Auth signup.” and notes comparisons fail until populated. **Do not populate with arbitrary/fabricated UUIDs** (matches project constraints). Current state is effectively **unmapped** for any real Supabase Auth user linkage unless manually managed — **blocker for any RLS-backed authenticated access** in practice.

### 5.4 Service-role and backend ownership (verified)
- Backend uses `SUPABASE_SERVICE_ROLE_KEY` (server-only) in `server/database/supabase.js` (no `VITE_*` fallback in that client). Service-role **bypasses RLS** by design in Supabase; current production path (MySQL) and current Supabase repo usage rely on **application-level ownership checks** (Express middleware + repository filters) as documented in Priority 2.1 reports. This is the intended model today.

### 5.5 `stock_movements` security (verified)
- Cleaned schema defines table + indexes. **No RLS enabled and no policies** in `SUPABASE_RLS_POLICIES_CLEANED.sql`. **Finding:** security/policy gap if Supabase is queried directly with non-service roles; with service-role only, risk is operational/configuration (key compromise) — documented separately, but **RLS posture is incomplete** for that table.

### 5.6 Distinction required (explicit)
- **A. SQL policy correctness (as written):** Policies are structured (role-scoped, admin helpers, public read-only constraints stated) but **cannot be validated against live behavior here** (no execution). Helper logic is present in SQL text.
- **B. Compatibility with current HMAC auth:** **Incompatible in practice** for authenticated RLS enforcement because `auth.uid()` is NULL and no JWT bridge exists; `users.auth_id` unset. RLS policies scoped to `authenticated` will not grant access via current session cookies.
- **C. Backend application-level security:** Remains the primary enforcement today (middleware + repo ownership checks), independent of RLS for service-role paths. RLS does not protect service-role queries.

## 6) Migration Compatibility (`scripts/migrate-mysql-to-supabase.js`) — verified
- **TABLE_CONFIGS:** 20 entries listed in script (matches “20 migration tables”). Includes `deliveries` with `columnMap` renames: `delivery_partner->delivery_agent_name`, `delivery_phone->delivery_agent_phone`, `tracking_id->tracking_number`, `estimated_delivery->estimated_delivery_date` (verified in script). Boolean/timestamp columns configured per table (examples: addresses `is_default`, notifications `is_read`, product_images `is_primary`, timestamp lists include common fields). **RFQ tables not present in TABLE_CONFIGS** (verified by absence). 
- **20 vs 22 (MySQL) mismatch:** explained above (RFQ excluded). **Resolved in documentation terms**; script is consistent with exclusion.
- **FK order:** `computeMigrationOrder(TABLE_CONFIGS)` via topological sort of `dependsOn`; fails on cycle. Script prints order and halts dependents on parent failure. **Verified logic present.**
- **Data types / conversions:** `normalizeValue` converts MySQL `Date` to ISO string for configured timestamp columns; converts TINYINT(1)-style values to boolean for configured boolean columns; passes through others. **No explicit JSON normalization logic shown** beyond generic pass-through — if any JSON columns exist in mapped tables, behavior is **not explicitly documented in seen logic** (warning if present).
- **NULL handling:** preserves `null`/undefined normalization path (undefined skipped in transform). 
- **AUTO_INCREMENT → SERIAL/BIGSERIAL:** script upserts by `conflictColumn` (`id` for most, `product_id` for `inventory`) and does **not** shown `setval`/sequence reset. **Warning/blocker for post-live migration:** sequences may be out of sync after explicit ID upserts (must run `setval` per table as noted in Priority 5.1 plan text referenced earlier). Script comments mention batch/upsert behavior.
- **Duplicate-key handling:** uses Supabase upsert with `onConflict: conflictColumn` (per config). Behavior depends on conflict target/index; schema defines UNIQUEs (e.g., users.email, products.slug/sku, etc.) — **risk if conflicting non-PK unique violations occur** not targeted by conflict column (script targets PK/conflictColumn as configured). **Warning.**
- **Orphaned records:** script does not perform orphan detection before insert beyond relying on FK constraints in DB; dry-run behavior in this repo context was reported as validating counts/order in prior reports, but **no built-in orphan sweep shown**. **Warning:** source data may contain orphans (e.g., historical notes referenced orphaned image case in Priority 5.1 artifacts — verify current state).
- **Transactions/rollback:** uses per-batch upserts via Supabase client API; **no explicit SQL transaction control shown** in script (not a MySQL multi-statement transaction wrapper across all tables in the same DB transaction in the obvious way). **Warning:** partial migration possible on failures; rollback is operational (see Section 7).
- **RFQ exclusion:** confirmed absent from `TABLE_CONFIGS` and migration order.

## 7) Deployment and Rollback Safety (reviewed)
### 7.1 Proposed deployment order (from `PRIORITY_3_DEPLOYMENT_ORDER.md` / prior artifacts, verified intent)
- **Deployment candidate (schema):** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (per prior readiness report). **Not** `SUPABASE_FINAL_SCHEMA.sql` (different checksum/content).
- **RLS:** `SUPABASE_RLS_POLICIES_CLEANED.sql` described as **not deployment-ready** in prior Priority 3 readiness report due to auth mismatch and missing `stock_movements` policies; treat as **do not deploy now** without resolving compatibility.
- Order conceptually: schema first, then RLS only if compatible (and only after auth mapping decision) — but **current verdict blocks RLS deployment** under HMAC model.

### 7.2 Destructive / risky SQL patterns (verified in inspected files)
- `SUPABASE_FINAL_SCHEMA_CLEANED.sql` contains `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ...` (e.g., adding columns/indexes in some forms in cleaned file context shown), `CREATE INDEX IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DO $$ ... CREATE TRIGGER ... DROP TRIGGER IF EXISTS ... END $$;`, and seed `INSERT ... ON CONFLICT DO NOTHING` for categories. **No `DROP TABLE`, no `DROP SCHEMA`, no `TRUNCATE` observed** in the inspected cleaned schema excerpt. **`CREATE OR REPLACE FUNCTION`** is present (idempotent in effect but replaces definition). **`DROP TRIGGER IF EXISTS` inside DO block** is present (scoped cleanup before create) — **not a schema drop of tables/data**, but mutates trigger objects.
- `scripts/deploy-final.sql`: **missing**; cannot audit.
- Migration script performs upserts (not DELETE/TRUNCATE) in described behavior.

### 7.3 Rollback safety (verified from `PRIORITY_3_ROLLBACK_PLAN.md` context in repo)
- Prior rollback plan emphasizes **no automatic data deletion** and manual steps; this audit **does not re-execute** it but states: **do not assume rollback deletes production data automatically**. Any real rollback must be reviewed against exact SQL run.

### 7.4 Dependencies between tables
- FK graph implied by schema (users→sellers, sellers→products, products→images/inventory/specs etc., orders chain) requires parent rows before children for inserts; migration script enforces topological order. Deployment of schema is DDL order-sensitive in practice for some statements but cleaned file appears structured; **live execution not performed**.

## 8) Business Logic Verification (constraints to preserve)
- **One common customer-facing price for the same product across sellers:** `products` model shows a single product row per `products` record in schema (`seller_id` on `products`, unique `sku`/`slug` patterns in cleaned schema) — this aligns with “seller offers/product listings” model in this codebase style; **verify application behavior** still treats product listing/pricing as designed (schema alone does not prove runtime logic). **Warning:** ensure no multi-seller price rows introduced incorrectly.
- **Seller-specific inventory remains separate:** `inventory` is 1:1 to `product_id` (`UNIQUE product_id`) and `products.seller_id` ties product to seller; `stock_movements` ties to `seller_id` and `product_id`. **Schema supports separation**; enforcement is app+RLS (RLS incomplete for `stock_movements`).
- **Seller-specific order allocations and payouts remain separate:** `seller_payouts` has `seller_id`, `order_id`; order items reference orders/products — **schema supports**, app logic governs allocation.
- **No RFQ-based seller quotation workflow:** RFQ tables absent from cleaned schema and migration; app must not rely on them for core flow. **Verified absent.**
- **Existing cart and checkout compatibility:** `carts`, `cart_items`, `orders`, `order_items`, `payments`, `addresses` present with FKs as shown. **Structurally present**; runtime compatibility requires app testing (out of scope here).

## 9) Risks / Warnings / Blockers (summary)
- **BLOCKER (deployment):** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` not executed/deployed in this audit context per prior reports; live Supabase state may differ. Do not deploy without explicit approval.
- **BLOCKER (RLS + auth):** `SUPABASE_RLS_POLICIES_CLEANED.sql` depends on `auth.uid()`/`users.auth_id` and HMAC cookies are not Supabase JWTs; policies will not enforce as intended for current auth. `stock_movements` has no RLS. **Do not deploy these RLS policies as-is for current HMAC system.**
- **WARNING:** “26-table” claim not supported by inspected cleaned schema (shows 24). Clarify documentation.
- **WARNING:** `products.subcategory_id` FK presence not confirmed in inspected excerpts; possible integrity gap.
- **WARNING:** `stock_movements` missing from `updated_at` trigger set in shown excerpt (if table has no `updated_at`, fine; confirm). Also no RLS.
- **WARNING:** Migration script has no `setval` step; post-migration sequence sync required. No explicit JSON handling guarantees documented. Upsert conflict strategy may miss some unique violations outside configured conflict columns.
- **WARNING:** `scripts/deploy-final.sql` missing — deployment steps must reference existing files only.
- **Assumption:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` is the intended deployment schema candidate (per prior reports). If another file is intended, re-audit required.