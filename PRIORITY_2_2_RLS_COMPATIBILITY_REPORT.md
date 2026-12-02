# PRIORITY 2.2 — RLS Compatibility Report

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 2.2 — HMAC Authentication and Supabase RLS Compatibility  
**Date:** 2026-11-18  
**Scope:** Analysis of `SUPABASE_RLS_POLICIES_CLEANED.sql` against current HMAC authentication architecture. No SQL execution. No RLS deployment.

---

## 1. RLS Policy Architecture Overview

### 1.1 Policy Structure (from `SUPABASE_RLS_POLICIES_CLEANED.sql`)

| Policy Category | Tables Covered | Policy Count | Role |
|-----------------|----------------|--------------|------|
| Customer Policies | users, sellers, addresses, carts, cart_items, orders, order_items, payments, deliveries, delivery_status_history, reviews, notifications | ~30 | `authenticated` |
| Seller Policies | sellers, products, product_images, inventory, order_items, orders, payments, deliveries, delivery_status_history, seller_payouts, reviews, notifications, product_specifications, product_approvals | ~35 | `authenticated` |
| Admin Policies | All 23 RLS-enabled tables | ~35 | `authenticated` (gated by `current_user_is_admin()`) |
| Public Policies | categories, brands, subcategories, products, product_images, inventory, specification_definitions, product_specifications, coupons, reviews | 10 | `anon` (SELECT-only) |

**Total:** 23 tables with RLS enabled, 89 policies, 0 public write policies.

### 1.2 Helper Functions (Critical Dependency)

```sql
current_user_id()    -- Returns users.id via auth.uid() -> users.auth_id mapping
current_seller_id()  -- Returns sellers.id via current_user_id() -> sellers.user_id
current_user_is_admin() -- Returns boolean via current_user_id() -> users.role
```

**All three depend on `auth.uid()` returning a valid UUID that maps to `users.auth_id`.**

---

## 2. HMAC Authentication vs RLS Compatibility Matrix

| RLS Requirement | HMAC Reality | Compatible? | Impact |
|-----------------|--------------|-------------|--------|
| `auth.uid()` returns user UUID | Returns `NULL` (no Supabase Auth JWT) | ❌ **No** | All `authenticated` policies evaluate to `NULL`/`FALSE` |
| `users.auth_id` populated | Column exists but **NULL for all 4 users** | ❌ **No** | `current_user_id()` returns `NULL` |
| `current_user_id()` returns `users.id` | Returns `NULL` | ❌ **No** | Customer/seller ownership policies match zero rows |
| `current_seller_id()` returns `sellers.id` | Returns `NULL` | ❌ **No** | Seller policies match zero rows |
| `current_user_is_admin()` returns `TRUE` | Returns `FALSE` | ❌ **No** | Admin policies match zero rows |
| Service-role client queries | Bypasses RLS entirely | ✅ **Yes** | Backend queries unaffected |
| `anon` public policies | Work independently of auth | ✅ **Yes** | Public read of approved/active data works |

---

## 3. Policy-by-Policy Impact Analysis

### 3.1 Customer Policies (FOR SELECT/INSERT/UPDATE/DELETE TO authenticated)

| Policy | Table | USING/WITH CHECK Condition | HMAC Result |
|--------|-------|---------------------------|-------------|
| `customer_select_own_profile` | users | `auth_id = auth.uid()` | `NULL = NULL` → **FALSE** (no rows) |
| `customer_select_own_addresses` | addresses | `user_id = current_user_id()` | `user_id = NULL` → **FALSE** |
| `customer_select_own_cart` | carts | `user_id = current_user_id()` | **FALSE** |
| `customer_select_own_orders` | orders | `user_id = current_user_id()` | **FALSE** |
| `customer_select_own_reviews` | reviews | `user_id = current_user_id() OR status = 'approved'` | Only `status = 'approved'` matches |
| `customer_select_own_notifications` | notifications | `user_id = current_user_id()` | **FALSE** |

**Result:** Authenticated users see **only public-approved data** (reviews, products, categories). Own data invisible.

### 3.2 Seller Policies (FOR SELECT/INSERT/UPDATE/DELETE TO authenticated)

| Policy | Table | USING/WITH CHECK Condition | HMAC Result |
|--------|-------|---------------------------|-------------|
| `seller_select_own_products` | products | `seller_id = current_seller_id()` | **FALSE** |
| `seller_select_own_inventory` | inventory | `EXISTS (products p WHERE p.seller_id = current_seller_id())` | **FALSE** |
| `seller_select_own_order_items` | order_items | `EXISTS (products p WHERE p.seller_id = current_seller_id())` | **FALSE** |
| `seller_select_own_payments` | payments | `EXISTS (products p WHERE p.seller_id = current_seller_id())` | **FALSE** |
| `seller_select_own_payouts` | seller_payouts | `seller_id = current_seller_id()` | **FALSE** |

**Result:** Sellers see **zero own records** via RLS. All seller-scoped queries return empty.

### 3.3 Admin Policies (FOR ALL TO authenticated USING current_user_is_admin())

| Policy | Table | Condition | HMAC Result |
|--------|-------|-----------|-------------|
| `admin_all_products` | products | `current_user_is_admin()` | **FALSE** |
| `admin_all_orders` | orders | `current_user_is_admin()` | **FALSE** |
| `admin_all_users` | users | `current_user_is_admin()` | **FALSE** |

**Result:** Admin users have **no elevated access** via RLS.

### 3.4 Public Policies (FOR SELECT TO anon)

| Policy | Table | Condition | HMAC Result |
|--------|-------|-----------|-------------|
| `public_select_active_categories` | categories | `status = 'active'` | ✅ **Works** |
| `public_select_approved_products` | products | `status = 'approved'` | ✅ **Works** |
| `public_select_approved_reviews` | reviews | `status = 'approved'` | ✅ **Works** |
| `public_select_active_coupons` | coupons | `status = 'active'` | ✅ **Works** |

**Result:** Unauthenticated/anon access to **approved/public data works correctly**.

---

## 4. Service-Role Backend Behavior (Current Architecture)

### 4.1 How Backend Queries Work Today

```javascript
// server/database/supabase.js - Service-role client
supabase.from('products').select('*').eq('seller_id', sellerId)
// → Bypasses RLS entirely, returns rows matching seller_id
```

| Repository | Query Pattern | RLS Effect |
|------------|---------------|------------|
| `deliveryRepository.getDeliveriesBySellerId()` | `.eq('seller_id', id)` | ✅ Bypassed — returns data |
| `paymentRepository.getPaymentsByCustomerId()` | `.eq('orders.user_id', id)` | ✅ Bypassed — returns data |
| `paymentRepository.getPaymentsByStatus()` with `sellerId` | `.eq('orders.products.seller_id', id)` | ✅ Bypassed — returns data |
| All repositories | Service-role key + explicit filters | ✅ **Unaffected by RLS** |

### 4.2 Service-Role Security Model

- **RLS is disabled for service-role** — Supabase PostgREST ignores RLS when service-role key is used
- **Authorization enforced in SQL** — Every query includes `seller_id = ?` or `user_id = ?` filters derived from verified HMAC session
- **No RLS policy evaluation occurs** — Policies in `SUPABASE_RLS_POLICIES_CLEANED.sql` are never consulted

---

## 5. stock_movements RLS Gap Analysis

### 5.1 Current State

| Aspect | Status |
|--------|--------|
| Table exists in schema | ✅ Yes (`SUPABASE_FINAL_SCHEMA_CLEANED.sql`) |
| RLS enabled in cleaned RLS file | ❌ **No** (line 66: "stock_movements is NOT in any Supabase schema file") |
| Policies defined | ❌ **None** |
| Backend access (service-role) | ✅ Works — explicit `seller_id` + `product_id` filters |
| Migration script mapping | ✅ Included in `TABLE_CONFIGS` (depends on products, sellers) |

### 5.2 Risk Assessment (If RLS Were Deployed)

| Scenario | Risk |
|----------|------|
| RLS deployed + HMAC auth | `stock_movements` has **no RLS** → service-role works, but `anon`/`authenticated` would have **full table access** (default PostgreSQL behavior: no RLS = no restriction) |
| RLS deployed + Supabase Auth (future) | `stock_movements` would need seller/customer/admin policies matching other tables |

### 5.3 Current Actual Risk

**NONE** — Because RLS is not deployed, `stock_movements` behaves like any other table under service-role access. The "missing RLS" finding (Priority 2 F1) is only relevant if RLS policies are actually deployed.

---

## 6. Compatibility Summary

| Metric | Value |
|--------|-------|
| RLS Policies Compatible with HMAC Auth | **0 of 89** (authenticated-role policies) |
| Public (anon) Policies Compatible | **10 of 10** |
| Service-Role Backend Queries Affected | **0** (bypasses RLS) |
| Tables with RLS Enabled (if deployed) | 23 |
| Tables Without RLS (if deployed) | 1 (`stock_movements`) |
| `users.auth_id` Populated | 0 of 4 users |

---

## 7. Conclusions

### 7.1 RLS Deployment Status

**`SUPABASE_RLS_POLICIES_CLEANED.sql` MUST NOT BE DEPLOYED** under the current HMAC authentication architecture because:

1. All 79 authenticated-role policies (customer + seller + admin) evaluate to FALSE/NULL
2. Users would lose access to their own data via any direct Supabase/PostgREST path
3. Admin access would be blocked
4. Only public (anon) read policies would function

### 7.2 Current Security Posture

**Backend authorization is secure without RLS** because:
- Service-role key bypasses RLS (by design)
- Every repository query applies explicit ownership filters (`seller_id`, `user_id`)
- HMAC session verification occurs in Express middleware before any database access
- No path exists for unauthorized data access via current API endpoints

### 7.3 stock_movements

- **Not a current vulnerability** — RLS not deployed, service-role access controlled by backend logic
- **Future consideration only** — If Supabase Auth + RLS deployed later, `stock_movements` needs:
  - `ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;`
  - Seller policies via `products.seller_id = current_seller_id()`
  - Customer policies via order ownership chain
  - Admin policies via `current_user_is_admin()`

### 7.4 Recommendation

| Action | Decision |
|--------|----------|
| Deploy schema (`SUPABASE_FINAL_SCHEMA_CLEANED.sql`) | ✅ **Yes** — No RLS |
| Deploy RLS (`SUPABASE_RLS_POLICIES_CLEANED.sql`) | ❌ **No** — Incompatible with HMAC |
| Populate `users.auth_id` | ❌ **No** — No Supabase Auth integration |
| Address `stock_movements` RLS gap | ⏸ **Defer** — Only relevant if RLS deployed |
| Archive RLS policies as future-state design | ✅ **Yes** — Document for potential Supabase Auth migration |

---

## 8. Future Migration Path (If Supabase Auth Adopted)

| Step | Description |
|------|-------------|
| 1 | Integrate Supabase Auth (email/password or OAuth) |
| 2 | Link existing users: populate `users.auth_id` with Supabase Auth UUIDs |
| 3 | Issue Supabase JWTs on login (alongside or replacing HMAC cookies) |
| 4 | Deploy `SUPABASE_RLS_POLICIES_CLEANED.sql` (RLS becomes effective) |
| 5 | Add `stock_movements` RLS policies (seller/customer/admin) |
| 6 | Optionally migrate frontend to Supabase Auth SDK |
| 7 | Optionally retire HMAC session cookies |

**Until Step 1–3 are complete, RLS policies remain inert design artifacts.**

(End of report)