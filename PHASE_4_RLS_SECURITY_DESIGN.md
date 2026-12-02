# Phase 4 RLS Security Design — Supabase Access Control

**Project:** Constructor Marketplace  
**Date:** November 17, 2026  
**Supabase Project URL:** `https://odnhclwebingjqgefogz.supabase.co`  
**Primary Database:** MySQL (`construction_marketplace`) — untouched  
**Supabase Table Status:** Zero tables materialized in live Supabase (all 25 tables return HTTP 404)  
**Status:** Design only — not deployed, not tested  
**Approval required before deployment.**

---

## 1. Database Structure Inspection

Tables verified across `supabase_schema.sql` (Phase 1), `supabase_phase2_schema.sql` (Phase 2), and the MySQL `construction_marketplace` database. Zero tables exist in live Supabase; all column definitions below are taken from the schema definition files.

### Table inventory and ownership fields

| Table | Defined In | Ownership / FK to user/seller | RLS Applicable |
|-------|-----------|------------------------------|----------------|
| `users` | Phase 1 & 2 | `id` (PK), `role` (customer/seller/admin) | Yes — self |
| `sellers` | Phase 1 & 2 | `user_id` → `users.id` | Yes — seller owns via `user_id` |
| `categories` | Phase 1 & 2 | None (public read) | Yes — public read |
| `products` | Phase 1 & 2 | `seller_id` → `sellers.id` | Yes — seller-owned |
| `product_images` | Phase 1 & 2 | `product_id` → `products.id` → `seller_id` | Yes — via product |
| `inventory` | Phase 1 & 2 | `product_id` → `products.id` → `seller_id` | Yes — via product |
| `stock_movements` | MySQL only | Not in any Supabase schema | N/A — not in Supabase |
| `brands` | Phase 2 | None (public read) | Yes — public read |
| `subcategories` | Phase 2 | `category_id` → `categories.id` | Yes — public read |
| `addresses` | Phase 2 | `user_id` → `users.id` | Yes — customer-owned |
| `carts` | Phase 2 | `user_id` → `users.id` (unique) | Yes — customer-owned |
| `cart_items` | Phase 2 | `cart_id` → `carts.id` → `user_id` | Yes — via cart |
| `orders` | Phase 2 | `user_id` → `users.id` | Yes — customer-owned |
| `order_items` | Phase 2 | `order_id` → `orders.id` → `user_id`; `product_id` → `products.id` → `seller_id` | Yes — via order or product |
| `payments` | Phase 2 | `order_id` → `orders.id` → `user_id` | Yes — via order |
| `seller_payouts` | Phase 2 | `seller_id` → `sellers.id` | Yes — seller-owned |
| `deliveries` | Phase 2 | `order_id` → `orders.id` → `user_id` | Yes — via order |
| `delivery_status_history` | Phase 2 | `delivery_id` → `deliveries.id`; `changed_by` → `users.id` | Yes — via delivery/user |
| `reviews` | Phase 2 | `user_id` → `users.id`; `product_id` → `products.id` | Yes — customer-owned |
| `notifications` | Phase 2 | `user_id` → `users.id` | Yes — customer-owned |
| `specification_definitions` | Phase 2 | `category_id` → `categories.id` | Yes — public read |
| `product_specifications` | Phase 2 | `product_id` → `products.id` | Yes — via product |
| `product_approvals` | Phase 2 | `product_id` → `products.id`; `admin_id` → `users.id` | Yes — admin |
| `coupons` | Phase 2 | None (public read) | Yes — public read |
| `rfq_requests` | Phase 2 | `user_id` → `users.id` | Yes — customer-owned |
| `rfq_quotations` | Phase 2 | `rfq_id` → `rfq_requests.id`; `seller_id` → `sellers.id`; `product_id` → `products.id` | Yes — via RFQ or seller |

**Not in any Supabase schema file:** `stock_movements` (MySQL only). No RLS policy is generated for it.

---

## 2. Authentication Context

### Current authentication (MySQL + Express)

- **Login:** `POST /api/auth/login` (seller), `POST /api/admin/login` (admin)
- **Password verification:** bcrypt against `users.password` column
- **Session:** Custom signed session cookie (`constructor_seller_session`), payload contains `{ sub: userId, exp: timestamp }`, signed with `AUTH_TOKEN_SECRET`
- **Middleware:** `requireSeller`, `requireCustomer`, `requireAdmin` — verify session cookie, query MySQL `users`/`sellers` table, attach `request.seller` / `request.customer` / `request.admin`
- **Authorization:** Every seller route checks `products.seller_id = request.seller.sellerId` via EXISTS subqueries or JOIN conditions
- **No Supabase Auth:** There is no `auth.users` integration, no `auth.uid()`, no JWT from Supabase

### Supabase Auth integration requirements

Supabase RLS evaluates policies using `auth.uid()`, which returns the UUID of the authenticated Supabase Auth user. The existing `users` table uses `SERIAL` (integer) primary keys, and there is no `auth.users` mapping.

**To use Supabase Auth JWT identity with `auth.uid()`:**

1. Add an `auth_id UUID` column to the `users` table, unique and nullable, to map Supabase Auth users to the custom `users` table.
2. After a user signs up/logs in via Supabase Auth, populate `users.auth_id = auth.users.id`.
3. RLS policies reference `auth.uid()` and compare against `users.auth_id` (or directly against `auth_id` columns on owned tables).
4. **Do not silently replace** the existing bcrypt + session-cookie authentication. Both systems can coexist during a migration period:
   - Existing Express routes continue to use session cookies for MySQL-backed auth.
   - New Supabase/PostgREST direct access uses Supabase Auth JWT + RLS.
   - The Express backend (using `SUPABASE_SERVICE_ROLE_KEY`) bypasses RLS and performs explicit ownership checks, preserving current security semantics.

---

## 3. Service-Role Security Rules

| Rule | Implementation |
|------|---------------|
| `SUPABASE_SERVICE_ROLE_KEY` backend-only | Defined only in `.env` (server side). `server/supabase.js` reads it. Never bundled into Vite/React frontend. |
| Service role bypasses RLS | Express backend using service role performs explicit `seller_id` / `user_id` ownership checks in SQL (matching current `requireSeller` pattern). |
| Never trust browser-supplied IDs | `seller_id` or `user_id` from frontend query params/body is never trusted. Ownership is derived from the authenticated session. |
| Explicit backend ownership checks | All Express seller routes verify `products.seller_id = ?` against `request.seller.sellerId` before returning data. |

---

## 4. RLS Policy Design by Role

### CUSTOMERS

| Table | SELECT | INSERT | UPDATE | DELETE | Rationale |
|-------|--------|--------|--------|--------|-----------|
| `users` | own row (`auth_id = auth.uid()`) | No | own row | No | Read/update own profile only |
| `sellers` | own linked seller | No | No | No | Read own seller profile only |
| `categories` | All active | No | No | No | Public read |
| `products` | Approved/active only | No | No | No | Public read of approved products |
| `product_images` | Via approved products | No | No | No | Public read of approved product images |
| `inventory` | Via own products (seller only) | No | No | No | Customer cannot read inventory |
| `addresses` | own rows | own rows | own rows | own rows | `user_id = auth_id_of(auth.uid())` |
| `carts` | own cart | own cart | own cart | own cart | `user_id = auth_id_of(auth.uid())` |
| `cart_items` | Via own cart | Via own cart | Via own cart | Via own cart | Nested ownership through `carts` |
| `orders` | own orders | own orders | own orders (limited fields) | No | `user_id = auth_id_of(auth.uid())` |
| `order_items` | Via own orders | Via own orders | Via own orders | No | Nested ownership through `orders` |
| `payments` | Via own orders | No | No | No | Read payment for own orders |
| `deliveries` | Via own orders | No | No | No | Read delivery for own orders |
| `delivery_status_history` | Via own orders | No | No | No | Read history for own orders |
| `reviews` | own reviews + approved public | own reviews | own reviews | own reviews | `user_id = auth_id_of(auth.uid())` |
| `notifications` | own notifications | No | own (is_read only) | No | `user_id = auth_id_of(auth.uid())` |
| `seller_payouts` | No | No | No | No | Customer cannot access payouts |
| `rfq_requests` | own RFQs | own RFQs | own RFQs | own RFQs | `user_id = auth_id_of(auth.uid())` |
| `rfq_quotations` | Via own RFQs | No | No | No | Read quotes on own RFQs |
| `brands` | All active | No | No | No | Public read |
| `subcategories` | All active | No | No | No | Public read |
| `specification_definitions` | All active | No | No | No | Public read |
| `product_specifications` | Via approved products | No | No | No | Public read via products |
| `product_approvals` | No | No | No | No | Customer cannot access |
| `coupons` | All active | No | No | No | Public read |
| `stock_movements` | N/A | N/A | N/A | N/A | Not in Supabase schema |

### SELLERS

| Table | SELECT | INSERT | UPDATE | DELETE | Rationale |
|-------|--------|--------|--------|--------|-----------|
| `users` | own row | No | own row | No | Read/update own profile |
| `sellers` | own row | No | own row | No | `user_id = auth_id_of(auth.uid())` |
| `categories` | All active | No | No | No | Public read |
| `products` | own products | own products | own products | own products | `seller_id` linked to `sellers.user_id = auth_id` |
| `product_images` | Via own products | Via own products | Via own products | Via own products | Nested through `products` → `seller_id` |
| `inventory` | Via own products | Via own products | Via own products | Via own products | Nested through `products` → `seller_id` |
| `addresses` | No | No | No | No | Seller cannot access customer addresses |
| `carts` | No | No | No | No | Seller cannot access customer carts |
| `cart_items` | Via own products | No | No | No | Seller can see items containing their products |
| `orders` | Via own order items | No | No | No | Orders containing seller's products |
| `order_items` | Via own products | No | No | No | Only items for seller's products |
| `payments` | Via own order items | No | No | No | Payments for orders containing seller's products |
| `seller_payouts` | own payouts | No | No | No | `seller_id` linked to seller |
| `deliveries` | Via own order items | No | No | No | Deliveries for orders containing seller's products |
| `delivery_status_history` | Via own deliveries | No | No | No | History for seller's deliveries |
| `reviews` | Via own products | No | No | No | Reviews of seller's products |
| `notifications` | own notifications | No | own (is_read only) | No | Seller's own notifications |
| `rfq_requests` | Via own quotations | No | No | No | RFQs where seller has quoted |
| `rfq_quotations` | own quotations | own quotations | own quotations | own quotations | `seller_id` linked to seller |
| `brands` | All active | No | No | No | Public read |
| `subcategories` | All active | No | No | No | Public read |
| `specification_definitions` | All active | No | No | No | Public read |
| `product_specifications` | Via own products | No | No | No | Specs for own products |
| `product_approvals` | Via own products | No | No | No | Approvals for own products |
| `coupons` | All active | No | No | No | Public read |
| `stock_movements` | N/A | N/A | N/A | N/A | Not in Supabase schema |

**Critical seller isolation rule:** A seller can never access another seller's products, inventory, payouts, or quotations. All seller-scoped policies must join through `sellers` where `sellers.user_id = auth_id_of(auth.uid())`.

### ADMINS

| Table | SELECT | INSERT | UPDATE | DELETE | Rationale |
|-------|--------|--------|--------|--------|-----------|
| `users` | All | No | All | No | Admin manages user accounts |
| `sellers` | All | No | All (status) | No | Admin approves/rejects sellers |
| `categories` | All | All | All | No | Admin manages categories |
| `products` | All | No | All (status/approval) | No | Admin manages product lifecycle |
| `product_images` | All | No | No | No | Admin reads images |
| `inventory` | All | No | All | No | Admin manages inventory |
| `addresses` | All | No | No | No | Admin reads addresses |
| `carts` | All | No | No | No | Admin reads carts |
| `cart_items` | All | No | No | No | Admin reads cart items |
| `orders` | All | No | All (status) | No | Admin manages orders |
| `order_items` | All | No | No | No | Admin reads order items |
| `payments` | All | No | No | No | Admin reads payments |
| `seller_payouts` | All | No | All (status) | No | Admin manages payouts |
| `deliveries` | All | No | All | No | Admin manages deliveries |
| `delivery_status_history` | All | All | No | No | Admin writes history |
| `reviews` | All | No | All (status) | No | Admin moderates reviews |
| `notifications` | All | All | All | No | Admin manages notifications |
| `seller_payouts` | All | No | All | No | Admin manages payouts |
| `brands` | All | All | All | No | Admin manages brands |
| `subcategories` | All | All | All | No | Admin manages subcategories |
| `specification_definitions` | All | All | All | No | Admin manages specs |
| `product_specifications` | All | No | All | No | Admin manages specs |
| `product_approvals` | All | All | All | No | Admin approves products |
| `coupons` | All | All | All | No | Admin manages coupons |
| `rfq_requests` | All | No | All (status) | No | Admin manages RFQs |
| `rfq_quotations` | All | No | All (status) | No | Admin manages quotes |
| `stock_movements` | N/A | N/A | N/A | N/A | Not in Supabase schema |

**Admin identification:** `users.role = 'admin'` and `auth_id = auth.uid()`.

### PUBLIC (unauthenticated)

| Table | SELECT | Rationale |
|-------|--------|-----------|
| `categories` | `status = 'active'` | Public category browsing |
| `products` | `status = 'approved'` | Public product catalog |
| `product_images` | Via approved products | Public product images |
| `brands` | `status = 'active'` | Public brand listing |
| `subcategories` | `status = 'active'` | Public subcategory listing |
| `specification_definitions` | `status = 'active'` | Public spec definitions |
| `product_specifications` | Via approved products | Public product specs |
| `coupons` | `status = 'active'` | Public coupon listing |
| `reviews` | `status = 'approved'` | Public approved reviews |
| All other tables | No access | No public write access to any table |

**No public INSERT/UPDATE/DELETE on any table.** Public access is read-only on approved/active records only.

---

## 5. Policy Implementation Notes

### `auth.uid()` mapping helper

Since `users.id` is `SERIAL` (integer) and `auth.uid()` returns a UUID, policies cannot directly compare `users.id = auth.uid()`. Two approaches:

**Option A (recommended):** Add `auth_id UUID UNIQUE` column to `users`. Policies compare `users.auth_id = auth.uid()`.

**Option B (transitional):** Create a SQL function `current_user_id()` that resolves `auth.uid()` to `users.id` via a session variable or mapping table. Less secure; not recommended for production.

The SQL file (`supabase_phase4_rls_policies.sql`) uses `auth.uid()` directly with the assumption that an `auth_id` column exists on `users` and is propagated to owned tables where needed, OR uses `auth.uid()` directly on tables that store `auth_id`.

### Tables without direct user/seller ownership

For tables like `cart_items`, `order_items`, `payments`, `deliveries`, `delivery_status_history`, `product_images`, `inventory`, `rfq_quotations`, `product_specifications`, `product_approvals` — ownership is indirect through a parent table. RLS policies use JOINs or subqueries through the ownership chain.

### Conflicting/duplicate policy avoidance

Each table gets exactly:
- One policy per role per operation (SELECT, INSERT, UPDATE, DELETE)
- Policy names are unique and prefixed with role (e.g., `customer_select_own_orders`)
- No overlapping policies granting the same privilege to the same role

### `stock_movements`

Not defined in any Supabase schema file. No RLS policy is generated. If added later, it should follow the `inventory` → `products` → `sellers` ownership chain.

---

## 6. Supabase Auth Compatibility & Migration

### What must change

1. **`users` table:** Add `auth_id UUID UNIQUE NULLABLE` column to map Supabase Auth users to custom user records.
2. **Authentication flow:** New users sign up via Supabase Auth. `users.auth_id` is populated on account creation/linking.
3. **Session cookies:** Existing Express session-cookie auth remains for current users. New Supabase Auth users can use either session cookies (via Express) or Supabase JWT (via PostgREST/RLS).
4. **`server/supabase.js`:** Already configured with `SUPABASE_SERVICE_ROLE_KEY` fallback to `VITE_SUPABASE_ANON_KEY`. Service role key must be backend-only.

### What must NOT change

- Do not remove bcrypt password hashing from `users.password`.
- Do not remove Express session-cookie middleware (`requireSeller`, `requireCustomer`, `requireAdmin`).
- Do not remove ownership checks in Express routes (`products.seller_id = ?` checks).
- Do not modify `.env`, MySQL, or Express/React source files as part of this design.

### Migration path

1. Materialize Supabase tables (run `supabase_phase2_schema.sql`).
2. Add `auth_id UUID UNIQUE` to `users` table.
3. Deploy RLS policies (`supabase_phase4_rls_policies.sql`).
4. Configure `SUPABASE_SERVICE_ROLE_KEY` in `.env` (backend only).
5. Existing Express backend continues to use MySQL as primary store with service-role Supabase access for RLS-bypassed operations.
6. Frontend can gradually migrate to Supabase Auth JWT for PostgREST direct access.

---

## 7. Security Guarantees

| Guarantee | Mechanism |
|-----------|-----------|
| Seller isolation | All seller policies join through `sellers` where `sellers.user_id = auth_id` |
| Customer data isolation | All customer policies filter by `user_id = auth_id` |
| Admin gating | Admin policies require `users.role = 'admin'` |
| No public writes | No INSERT/UPDATE/DELETE policies for `public` (unauthenticated) role |
| Service-role backend ownership | Express backend verifies `seller_id` / `user_id` in SQL regardless of RLS |
| No secret exposure | `SUPABASE_SERVICE_ROLE_KEY` never in frontend bundle |

---

## 8. Remaining Work Before Deployment

1. Materialize tables in Supabase (execute `supabase_phase2_schema.sql`).
2. Add `auth_id UUID UNIQUE` column to `users` table.
3. Configure `SUPABASE_SERVICE_ROLE_KEY` in `.env`.
4. Deploy `supabase_phase4_rls_policies.sql` in Supabase SQL Editor.
5. Test each policy with authenticated seller, customer, admin, and anonymous sessions.
6. Verify Express backend ownership checks still function with service-role Supabase client.
7. Do not claim security is implemented until policies are deployed and tested.
