# PRIORITY_3_RLS_AUTH_COMPATIBILITY_REPORT.md
Project: `C:\Users\saqui\OneDrive\Desktop\constructor`  
Date: 2026-11-18  
Scope: Static audit of Supabase RLS policy artifacts and compatibility with current HMAC-SHA256 session authentication (no SQL executed, no DB writes, no auth changes).

## 1) Artifacts Inspected (verified)
| File | Status | SHA-256 | Notes |
|---|---|---|---|
| `SUPABASE_RLS_POLICIES_CLEANED.sql` | Present | `D1F4DD34BEF4F794280E67CF2569633030DF9A0B9C2468AB0E09DEDFDDFEB753` | Cleaned RLS companion for Supabase schema; contains helper functions, RLS enable statements, policies, summary comments |
| `supabase_phase4_rls_policies.sql` | Present | `D9AF69DB1E324C59C93BF9077C6D5AF0804ED51723C2FEA474BDACE4D956985B` | Earlier phase RLS file; differs from cleaned file (not assumed equivalent). May contain historical/RFQ-era context not applicable to cleaned deployment target |
| `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | Present | `656D861DF029E6AEB169A4E4A66359935592F4E697140CF5EDD2F1BDDF616B74` | Defines `users.auth_id UUID UNIQUE NULL` and `stock_movements` table; prerequisite schema context for RLS |
| `server.js` | Present (inspected excerpts) | n/a (app source) | HMAC cookie `constructor_seller_session`, `readCookie/signSession/verifySession`, `requireSeller/requireCustomer/requireAdmin`, session from `AUTH_TOKEN_SECRET` |
| `server/database/supabase.js` | Present | n/a | Server-only Supabase client using `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (no `VITE_*` fallback), service-role bypasses RLS |
| `PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md`, `PRIORITY_2_1_*` | Present | as recorded in repo scan | Prior findings: F1 `stock_movements` missing RLS, F2 `auth.uid()`/HMAC mismatch, service-role bypass by design |

**Missing:** `scripts/deploy-final.sql` not found (not an RLS file but relevant to deployment sequencing).

## 2) Current Authentication Architecture (verified facts)
- **Mechanism:** Custom HMAC-SHA256 signed session cookie (`constructor_seller_session`) with Express middleware (`requireSeller`, `requireCustomer`, `requireAdmin`). Session payload carries `sub` (user id) and `exp`; verified with timing-safe comparison against `AUTH_TOKEN_SECRET`.
- **No Supabase Auth JWT in current flow:** RLS policy file header explicitly states auth.uid() returns NULL for existing sessions and policies scoped to authenticated users will not match via current session-cookie auth.
- **Backend data access:** Supabase service-role client (`SUPABASE_SERVICE_ROLE_KEY`) used server-side; **service-role bypasses RLS**. Ownership/authorization enforced in application code (middleware + repository query filters) — verified pattern in server routes and repos.

## 3) RLS Coverage: Tables Enabled/Disabled (verified from cleaned RLS SQL)
### 3.1 RLS enabled (23 tables)
As stated and enacted by `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in `SUPABASE_RLS_POLICIES_CLEANED.sql`:
1. `users`
2. `sellers`
3. `categories`
4. `brands`
5. `subcategories`
6. `products`
7. `product_images`
8. `inventory`
9. `addresses`
10. `carts`
11. `cart_items`
12. `orders`
13. `order_items`
14. `payments`
15. `seller_payouts`
16. `deliveries`
17. `delivery_status_history`
18. `reviews`
19. `notifications`
20. `specification_definitions`
21. `product_specifications`
22. `product_approvals`
23. `coupons`

### 3.2 RLS not enabled / no policies in cleaned RLS file (1 table in schema)
- **`stock_movements`**: present in `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (BIGSERIAL PK, FKs to products/sellers, indexes) but **no `ENABLE ROW LEVEL SECURITY` and no policies** defined in `SUPABASE_RLS_POLICIES_CLEANED.sql`. File comment notes table not covered by generated policies in that context. **Gap/blocker for complete RLS posture.**

## 4) Helper Functions and `auth_id` Dependency (verified)
Defined in cleaned RLS SQL:
- **`current_user_id()`**: reads `auth.uid()` and resolves to `users.id` via `users.auth_id = uid`. Returns `NULL` if no uid or no mapping.
- **`current_seller_id()`**: resolves `current_user_id()` to `sellers.id` via `sellers.user_id`.
- **`current_user_is_admin()`**: checks `users.role = 'admin'` for mapped user.

**Dependencies:** `auth.uid()` (Supabase Auth context) and populated `users.auth_id` mapping.
- `users.auth_id` exists in cleaned schema as `UUID UNIQUE NULL` (verified).
- **Population state:** **Not populated / not evidenced in artifacts**; policies/header state mapping must be populated after Supabase Auth signup. Until populated, helpers return NULL and ownership comparisons fail to match.
- **Constraint:** Do not populate `auth_id` with arbitrary/fabricated UUIDs. No Supabase Auth integration exists in current HMAC architecture.

## 5) Policy Inventory (verified counts and scope)
- **Total `CREATE POLICY` statements:** **89** (static count from cleaned RLS file).
- **Roles targeted:** `authenticated` (customer/seller/admin-scoped policies and admin-wide policies gated by `current_user_is_admin()`), `anon` (public SELECT-only policies).
- **Operations observed:** `FOR SELECT`, `FOR INSERT`, `FOR UPDATE`, `FOR DELETE`, `FOR ALL` (as applicable per policy in file).

### 5.1 Customer policies (authenticated, ownership via `current_user_id()` / `auth_id`)
Covers own-profile/users (scoped), own `sellers` link read, own `addresses` (CRUD), own `carts`/`cart_items` (CRUD via cart ownership), own `orders`/`order_items`/`payments`/`deliveries`/`delivery_status_history` (scoped via orders), own `reviews` and `notifications` (scoped). (Policy names verified in static scan include `customer_select_own_*`, `customer_insert_own_*`, etc.)

### 5.2 Seller policies (authenticated, ownership via `current_seller_id()` / product joins)
Covers own `sellers` profile, own `products` CRUD, own `product_images`/`inventory` via products, own `order_items`/`orders`/`payments`/`deliveries`/`delivery_status_history` via owned products/orders linkage as defined, own `seller_payouts`, reviews on own products, own notifications, own `product_specifications`/`product_approvals` read paths as defined.

### 5.3 Admin policies (authenticated + `current_user_is_admin()`)
Broad/full access patterns across RLS-enabled tables (SELECT/UPDATE/ALL depending on table), as named in file (e.g., `admin_select_all_*`, `admin_all_*`).

### 5.4 Public (anon) policies
SELECT-only on approved/active records: `categories`, `brands`, `subcategories`, `products`, `product_images` (via approved products), `inventory` (via approved products), `specification_definitions`, `product_specifications` (via approved products), `coupons`, `reviews` (approved). **No public write policies.**

## 6) `auth.uid()` Usage and HMAC Compatibility (verified)
- **All authenticated-ownership policy logic depends (directly or via helpers) on `auth.uid()` / mapped `users.auth_id`.** Under current HMAC cookie sessions (no Supabase JWT), `auth.uid()` is NULL → helper functions return NULL → **authenticated RLS policies will not match intended rows**.
- **Implication:** RLS as authored is **not compatible** with the current production authentication model for enforcing access. It is suitable only for a future Supabase Auth JWT + populated `auth_id` model (and still must be validated live).

## 7) `stock_movements` Security Assessment (verified)
- **Schema:** table exists with `seller_id`, `product_id`, movement fields, indexes (cleaned schema).
- **RLS:** **not enabled**, **no policies** in cleaned RLS file.
- **Current mitigation:** backend service-role access with application-level seller scoping in repositories/middleware (where used). Direct PostgREST/anon/authenticated access without RLS would be unsafe if exposed; **service-role bypass means RLS would not protect those queries anyway**, but lack of RLS is a gap for defense-in-depth and future direct access.

## 8) Distinction of Security Properties (required)
### A. SQL policy correctness (as written, static)
- **Verified:** policies are structurally defined, role-targeted, and include admin helpers and public read restrictions; 89 policies over 23 tables with no RLS on `stock_movements`.
- **Not verified:** runtime correctness, performance, or absence of edge-case leakage under real data/JWT contexts (no execution performed).

### B. Compatibility with current HMAC authentication
- **Verified incompatible for enforcement:** HMAC session cookies do not populate `auth.uid()`; `users.auth_id` mapping not established; authenticated policies will not function as intended for current users/sessions.
- **Conclusion:** deploying these policies does **not** provide working row-level access control for the current HMAC-based app flows and may create confusion if assumed active.

### C. Backend application-level security (current model)
- **Verified present in design/implementation artifacts:** Express middleware (`requireSeller/Customer/Admin`) derives identity from HMAC session, not user-supplied IDs; repositories use service-role client and apply explicit ownership filters (seller_id/user_id/order joins) as audited in Priority 2.1. This is the effective control plane today and **must remain mandatory** regardless of RLS state.

## 9) Findings, Warnings, Blockers
| ID | Type | Finding |
|---|---|---|
| R1 | Blocker | RLS policies depend on `auth.uid()` and `users.auth_id`; current HMAC auth cannot satisfy this. **Do not rely on or deploy RLS as current access control.** |
| R2 | Blocker | `users.auth_id` not populated and must not be fabricated; helper functions will not resolve identities. |
| R3 | Blocker/Warning | `stock_movements` lacks RLS enablement/policies in cleaned RLS SQL (incomplete coverage). |
| R4 | Warning | Service-role queries bypass RLS; key compromise remains high impact. Backend ownership checks are critical. |
| R5 | Assumption | If Supabase Auth is introduced later, mapping, policy testing, and `stock_movements` policies must be completed before enabling direct client access. |
| R6 | Missing information | No live Supabase policy execution/validation results; no proof of policy behavior against real JWTs. |

## 10) Compatibility Verdict (RLS/Auth)
- **Current HMAC architecture:** RLS policies in `SUPABASE_RLS_POLICIES_CLEANED.sql` are **not operationally compatible** as an enforcement mechanism.
- **Schema readiness implication:** RLS deployment is **blocked** until an explicit auth strategy (Supabase Auth + `auth_id` mapping or a proven alternative compatible with RLS context) is designed, approved, and validated — without replacing/breaking existing HMAC auth in production. Backend application-level checks remain mandatory in all cases.