# Supabase RLS & Database Security Audit Report

**Project:** Construction Marketplace  
**Date:** November 18, 2026  
**Status:** READ-ONLY AUDIT COMPLETE  
**Supabase Project:** `https://odnhclwebingjqgefogz.supabase.co`

---

## Executive Summary

This audit examines the Supabase Row Level Security (RLS) policies, authentication compatibility, and database access permissions against the current HMAC-SHA256 session cookie authentication system. **No tables exist in the live Supabase instance** (confirmed by Phase 6 and Step 1 verification reports — all PostgREST queries return HTTP 404). All findings are based on schema definitions and policy design documents only.

**Critical Finding:** The RLS policies in `SUPABASE_RLS_POLICIES_CLEANED.sql` are **designed for Supabase Auth JWT flow**, but the application uses **custom HMAC session cookies** with Express middleware. **`auth.uid()` returns NULL** for all current sessions, making ownership-based RLS policies ineffective until `users.auth_id` is populated and Supabase Auth is integrated.

---

## Task 1: Security Files Discovered

| File | Status | Description |
|------|--------|-------------|
| `SUPABASE_FINAL_SCHEMA.sql` | ✅ Found | 24-table schema with `users.auth_id UUID UNIQUE NULL` for RLS mapping |
| `SUPABASE_RLS_POLICIES_CLEANED.sql` | ✅ Found | 23 tables with RLS, helper functions, customer/seller/admin/public policies (RFQ removed) |
| `supabase_phase4_rls_policies.sql` | ✅ Found | Earlier version with RFQ tables (25 tables with RLS) |
| `server/database/supabase.js` | ✅ Found | **Primary backend client** — service-role key, no VITE_* fallback |
| `server/supabase.js` | ⚠️ Found | **Duplicate/legacy** — falls back to `VITE_SUPABASE_ANON_KEY` (security risk) |
| `src/lib/supabaseClient.js` | ❌ Not found | No frontend Supabase client exists |
| `server.js` | ✅ Found | HMAC session auth middleware (`requireSeller`, `requireCustomer`, `requireAdmin`) |
| `server/repositories/*.js` | ✅ Found | 11 read-only repositories using service-role client (bypasses RLS) |

---

## Task 2: Authentication Compatibility Analysis

### 2.1 Current Authentication Flow (HMAC Session Cookies)

**Cookie Name:** `constructor_seller_session`  
**Algorithm:** HMAC-SHA256 with `AUTH_TOKEN_SECRET` (32+ bytes)  
**Payload:** `{ sub: userId (int), exp: timestamp }`  
**Verification:** `verifySession()` in `server.js:135-158` — validates signature, expiry, parses `sub` as integer user ID

### 2.2 Role Verification Middleware

| Middleware | Table Queried | Role Check | Attaches to Request |
|------------|---------------|------------|---------------------|
| `requireSeller` | `users` + `sellers` (JOIN) | `u.role = 'seller'` AND `s.status = 'approved'` | `request.seller` |
| `requireCustomer` | `users` | `role = 'customer'` | `request.customer` |
| `requireAdmin` | `users` | `role = 'admin'` | `request.admin` |

### 2.3 Supabase Authentication Compatibility Matrix

| Aspect | Current (HMAC) | Supabase Auth (JWT) | Compatible? |
|--------|----------------|---------------------|-------------|
| User Identity Source | `session.sub` (MySQL `users.id` INT) | `auth.uid()` (UUID) | ❌ **No** |
| Role Storage | `users.role` VARCHAR in MySQL | `auth.jwt() -> role` claim or `users.role` | ❌ Different |
| Session Validation | Express middleware + MySQL lookup | Supabase Auth JWT validation | ❌ Separate |
| `users.auth_id` Column | Exists in schema (NULL) | Maps `auth.uid()` → `users.id` | ⚠️ **Not populated** |
| Service-Role Key Usage | Backend only (`server/database/supabase.js`) | Bypasses RLS entirely | ✅ Works but bypasses RLS |

### 2.4 Critical Mismatches Identified

1. **`auth.uid()` Returns NULL** — No Supabase Auth session exists for HMAC-authenticated users
2. **Type Mismatch** — `users.id` is SERIAL (INT), `auth.uid()` is UUID; `users.auth_id` (UUID) bridges this but is **NULL for all existing users**
3. **Helper Functions Return NULL** — `current_user_id()`, `current_seller_id()`, `current_user_is_admin()` all return NULL without `auth_id` mapping
4. **RLS Policies Scope to `authenticated` Role** — Supabase's `authenticated` role requires valid JWT; HMAC sessions don't create this
5. **Service-Role Bypasses RLS** — Backend repositories use service-role key → **RLS never enforced** for API calls
6. **Frontend Has No Supabase Client** — Direct PostgREST access impossible without Supabase Auth integration

### 2.5 Conclusion on Auth Compatibility

**RLS policies as written CANNOT protect data under current architecture.** The service-role key used by all backend repositories bypasses RLS entirely. RLS would only apply if:
- Frontend uses Supabase Auth JWT directly (PostgREST)
- `users.auth_id` is populated for all users
- Backend switches to anon key + user JWT for Supabase queries

---

## Task 3: Table-by-Table RLS Audit

Based on `SUPABASE_RLS_POLICIES_CLEANED.sql` (23 tables with RLS enabled). **Tables confirmed in `SUPABASE_FINAL_SCHEMA.sql` only.**

### Legend
- ✅ = Policy exists and appears correct for design intent
- ⚠️ = Policy exists but has limitation/concern
- ❌ = Missing policy or critical gap
- N/A = Table not in final schema

---

### 3.1 `users` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_profile` | authenticated | `auth_id = auth.uid()` | ⚠️ Requires `auth_id` populated |
| UPDATE | `customer_update_own_profile` | authenticated | `auth_id = auth.uid()` | ⚠️ Requires `auth_id` populated |
| SELECT | `admin_select_all_users` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin role |
| UPDATE | `admin_update_all_users` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin role |

**Gaps:** No public/anon read policy (correct — users are private). No INSERT policy (registration via backend only). **Admin policy uses `current_user_is_admin()` which returns FALSE when `auth_id` is NULL.**

---

### 3.2 `sellers` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_seller` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_profile` | authenticated | `id = current_seller_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `seller_update_own_profile` | authenticated | `id = current_seller_id()` | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_sellers` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |
| UPDATE | `admin_update_all_sellers` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No public read (correct). No INSERT (seller registration via backend). **Customer can read own seller profile — verify this matches business logic (customer ≠ seller typically).**

---

### 3.3 `categories` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_active_categories` | anon | `status = 'active'` | ✅ |
| ALL | `admin_all_categories` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No authenticated customer/seller write policies (correct — admin only). **Public read of active categories is appropriate for marketplace browsing.**

---

### 3.4 `brands` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_active_brands` | anon | `status = 'active'` | ✅ |
| ALL | `admin_all_brands` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Note:** Supabase-only table (not in MySQL). Public read of active brands is correct.

---

### 3.5 `subcategories` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_active_subcategories` | anon | `status = 'active'` | ✅ |
| ALL | `admin_all_subcategories` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Note:** Supabase-only table. Public read of active subcategories is correct.

---

### 3.6 `products` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_approved_products` | anon | `status = 'approved'` | ✅ |
| SELECT | `seller_select_own_products` | authenticated | `seller_id = current_seller_id()` | ⚠️ Requires `auth_id` |
| INSERT | `seller_insert_own_product` | authenticated | `seller_id = current_seller_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `seller_update_own_product` | authenticated | `seller_id = current_seller_id()` | ⚠️ Requires `auth_id` |
| DELETE | `seller_delete_own_product` | authenticated | `seller_id = current_seller_id()` | ⚠️ Requires `auth_id` |
| ALL | `admin_all_products` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Critical Business Logic Check:** ✅ **Common customer-facing prices across sellers** — products are seller-scoped but publicly readable when `status = 'approved'`. This matches the requirement that customers see same product regardless of seller (but each seller has own product entries).

**Gap:** No customer-specific product read policy (customers use public policy). No `SELECT` for sellers to see other sellers' products (correct — seller-scoped).

---

### 3.7 `product_images` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_approved_product_images` | anon | Via approved products | ✅ |
| SELECT | `seller_select_own_product_images` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| INSERT | `seller_insert_own_product_image` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| UPDATE | `seller_update_own_product_image` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| DELETE | `seller_delete_own_product_image` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_product_images` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gap:** No customer-specific policy (uses public). Seller policies correctly scoped to own products via JOIN.

---

### 3.8 `product_specifications` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_product_specs_via_approved_products` | anon | Via approved products | ✅ |
| SELECT | `seller_select_own_product_specs` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| ALL | `admin_all_product_specifications` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Note:** Supabase-only table. No INSERT/UPDATE/DELETE for sellers (specifications managed via product write? Check — seller policies only have SELECT). **Gap: Sellers cannot manage specifications via RLS if they manage products directly.**

---

### 3.9 `specification_definitions` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_active_spec_definitions` | anon | `status = 'active'` | ✅ |
| ALL | `admin_all_specification_definitions` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Note:** Supabase-only table. Admin-only write is correct (category-level definitions).

---

### 3.10 `inventory` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_inventory_via_approved_products` | anon | Via approved products | ✅ |
| SELECT | `seller_select_own_inventory` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| INSERT | `seller_insert_own_inventory` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| UPDATE | `seller_update_own_inventory` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| DELETE | `seller_delete_own_inventory` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| ALL | `admin_all_inventory` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Business Logic Check:** ✅ **Seller-specific inventory** — policies correctly scope to seller's products. Public read shows stock levels for approved products (marketplace requirement).

---

### 3.11 `stock_movements` — RLS: **NOT ENABLED**

| Status | Details |
|--------|---------|
| RLS Enabled | ❌ **NO** — Not in `SUPABASE_FINAL_SCHEMA.sql` RLS section |
| Policies | None defined in either RLS file |
| Risk | **HIGH** — If table exists without RLS, service-role bypasses but anon/authenticated could read all movements |

**Critical Finding:** `stock_movements` table exists in schema (line 342-353) but **RLS is NOT enabled** and **no policies exist** in either RLS file. The comment in both files: "`stock_movements is NOT in any Supabase schema file — no RLS policy generated`" is **incorrect** — the table IS in `SUPABASE_FINAL_SCHEMA.sql`.

---

### 3.12 `addresses` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_addresses` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_address` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_address` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| DELETE | `customer_delete_own_address` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_addresses` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No seller access to customer addresses (correct — privacy). No public read (correct).

---

### 3.13 `carts` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_cart` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_cart` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_cart` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| DELETE | `customer_delete_own_cart` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_carts` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gap:** No public/anon access (correct — carts are private).

---

### 3.14 `cart_items` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_cart_items` | authenticated | Via own cart | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_cart_item` | authenticated | Via own cart | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_cart_item` | authenticated | Via own cart | ⚠️ Requires `auth_id` |
| DELETE | `customer_delete_own_cart_item` | authenticated | Via own cart | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_cart_items` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gap:** No seller access (correct — cart items belong to customer).

---

### 3.15 `orders` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_orders` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_order` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_order` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_orders` | authenticated | Via order_items → products → seller | ⚠️ Requires `auth_id` |
| ALL | `admin_all_orders` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Business Logic Check:** ✅ **Seller sees orders containing their products** — policy correctly JOINs through `order_items` → `products` → `seller_id`. Customer sees own orders. Admin sees all.

**Gap:** Customer UPDATE policy allows full update — should restrict to specific fields (status, etc.). No public read (correct).

---

### 3.16 `order_items` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_order_items` | authenticated | Via own orders | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_order_item` | authenticated | Via own orders | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_order_items` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_order_items` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Business Logic Check:** ✅ **Seller sees items for their products only** — correct scoping.

---

### 3.17 `payments` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_payments` | authenticated | Via own orders | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_payments` | authenticated | Via orders → items → products → seller | ⚠️ Requires `auth_id` |
| SELECT | `admin_select_all_payments` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No INSERT/UPDATE/DELETE policies for any role (payments created by backend/webhooks). Seller can see payments for orders containing their products — correct.

---

### 3.18 `seller_payouts` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `seller_select_own_payouts` | authenticated | `seller_id = current_seller_id()` | ⚠️ Requires `auth_id` |
| ALL | `admin_all_seller_payouts` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Business Logic Check:** ✅ **Seller-scoped payouts** — correct. No customer access (correct). No public access (correct).

---

### 3.19 `deliveries` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_deliveries` | authenticated | Via own orders | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_deliveries` | authenticated | Via orders → items → products → seller | ⚠️ Requires `auth_id` |
| ALL | `admin_all_deliveries` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No INSERT/UPDATE/DELETE for customer/seller (deliveries managed by admin/logistics). Seller sees deliveries for orders with their products — correct.

---

### 3.20 `delivery_status_history` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_delivery_history` | authenticated | Via own orders | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_delivery_history` | authenticated | Via deliveries → orders → items → products → seller | ⚠️ Requires `auth_id` |
| ALL | `admin_all_delivery_history` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No write policies for customer/seller (correct — logistics managed by admin).

---

### 3.21 `reviews` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_approved_reviews` | anon | `status = 'approved'` | ✅ |
| SELECT | `customer_select_own_reviews` | authenticated | `user_id = current_user_id() OR status = 'approved'` | ⚠️ Requires `auth_id` |
| INSERT | `customer_insert_own_review` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_review` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| DELETE | `customer_delete_own_review` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_product_reviews` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| ALL | `admin_all_reviews` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Business Logic Check:** ✅ Customers read own + approved public. Sellers read reviews of their products. Public reads approved only. Correct.

---

### 3.22 `notifications` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `customer_select_own_notifications` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `customer_update_own_notification_read` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| SELECT | `seller_select_own_notifications` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| UPDATE | `seller_update_own_notification_read` | authenticated | `user_id = current_user_id()` | ⚠️ Requires `auth_id` |
| ALL | `admin_all_notifications` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Note:** Both customer and seller policies use `current_user_id()` — correct since both map to `users.id`. No INSERT/DELETE for users (notifications created by system).

---

### 3.23 `product_approvals` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `seller_select_own_product_approvals` | authenticated | Via own products | ⚠️ Requires `auth_id` |
| ALL | `admin_all_product_approvals` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No customer access (correct). Seller read-only. Admin full access. No public access.

---

### 3.24 `coupons` — RLS: ENABLED

| Operation | Policy | Role | Condition | Status |
|-----------|--------|------|-----------|--------|
| SELECT | `public_select_active_coupons` | anon | `status = 'active'` | ✅ |
| ALL | `admin_all_coupons` | authenticated | `current_user_is_admin()` | ⚠️ Requires `auth_id` + admin |

**Gaps:** No customer/seller write policies (coupons admin-managed). Public read of active coupons is correct for checkout.

---

### 3.25 Tables in Phase 4 but REMOVED in Cleaned (RFQ Excluded)

- `rfq_requests` — RLS enabled in phase4, **removed in cleaned** ✅
- `rfq_quotations` — RLS enabled in phase4, **removed in cleaned** ✅

---

## Task 4: Security Test Design (Evaluation Only)

### Scenario 1: Customer A attempts to read Customer B's private data

| Data Type | Current HMAC Backend | Supabase RLS (if deployed) |
|-----------|---------------------|----------------------------|
| Profile | ❌ Blocked by `requireCustomer` middleware (checks `session.sub`) | ⚠️ Would work IF `auth_id` mapped — `customer_select_own_profile` uses `auth_id = auth.uid()` |
| Addresses | ❌ Blocked by middleware | ⚠️ Would work IF `auth_id` mapped — `customer_select_own_addresses` uses `user_id = current_user_id()` |
| Orders | ❌ Blocked by middleware | ⚠️ Would work IF `auth_id` mapped — `customer_select_own_orders` uses `user_id = current_user_id()` |
| Cart | ❌ Blocked by middleware | ⚠️ Would work IF `auth_id` mapped — `customer_select_own_cart` uses `user_id = current_user_id()` |
| Notifications | ❌ Blocked by middleware | ⚠️ Would work IF `auth_id` mapped — `customer_select_own_notifications` uses `user_id = current_user_id()` |

**Verdict:** HMAC middleware **currently protects** all customer data. RLS policies **would protect** if `auth_id` populated and Supabase Auth used. **No vulnerability in current architecture.**

---

### Scenario 2: Seller A attempts to read Seller B's private data

| Data Type | Current HMAC Backend | Supabase RLS (if deployed) |
|-----------|---------------------|----------------------------|
| Products | ❌ Blocked by `requireSeller` + `seller_id` check in queries | ⚠️ Would work IF `auth_id` mapped — `seller_select_own_products` uses `seller_id = current_seller_id()` |
| Inventory | ❌ Blocked by middleware + query scoping | ⚠️ Would work IF `auth_id` mapped — `seller_select_own_inventory` via products JOIN |
| Orders | ❌ Blocked — query filters `p.seller_id = ?` | ⚠️ Would work IF `auth_id` mapped — `seller_select_own_orders` via order_items JOIN |
| Payouts | ❌ Blocked by middleware | ⚠️ Would work IF `auth_id` mapped — `seller_select_own_payouts` uses `seller_id = current_seller_id()` |
| Reviews | ❌ Blocked — query filters by seller's products | ⚠️ Would work IF `auth_id` mapped — `seller_select_own_product_reviews` via products JOIN |

**Verdict:** HMAC middleware + explicit `seller_id` in ALL seller queries **currently protects** seller data. RLS policies **would protect** if `auth_id` populated. **No vulnerability in current architecture.**

---

### Scenario 3: Unauthenticated user attempts to read private data

| Data Type | Current HMAC Backend | Supabase RLS (anon role) |
|-----------|---------------------|--------------------------|
| Users | ❌ 401 (no session) | ✅ No anon policy on `users` |
| Sellers | ❌ 401 | ✅ No anon policy on `sellers` |
| Addresses | ❌ 401 | ✅ No anon policy on `addresses` |
| Carts | ❌ 401 | ✅ No anon policy on `carts` |
| Orders | ❌ 401 | ✅ No anon policy on `orders` |
| Payments | ❌ 401 | ✅ No anon policy on `payments` |
| Payouts | ❌ 401 | ✅ No anon policy on `seller_payouts` |
| Deliveries | ❌ 401 | ✅ No anon policy on `deliveries` |
| Notifications | ❌ 401 | ✅ No anon policy on `notifications` |
| Reviews (own) | ❌ 401 | ✅ No anon policy for own reviews |
| Products (pending) | ❌ 401/403 | ✅ Anon only sees `status = 'approved'` |
| Inventory (pending) | ❌ 401/403 | ✅ Anon only sees via approved products |

**Verdict:** Both architectures correctly restrict private data. Public data (approved products, active categories, brands, subcategories, approved reviews, active coupons) is correctly readable by anon.

---

### Scenario 4: Service-Role Key Compromise

| Risk | Current Architecture |
|------|---------------------|
| Service-role key exposure | **CRITICAL** — Key in `.env` (line 21: `SUPABASE_SERVICE_ROLE_KEY=sb_secret_...`) |
| Backend usage | All 9 working repositories use service-role client (`server/database/supabase.js`) |
| RLS bypass | **Complete** — Service-role bypasses ALL RLS policies |
| Mitigation | Key is backend-only (not in VITE_*), but `.env` contains it in plaintext |

**Finding:** The service-role key provides **unrestricted database access**. If compromised, attacker has full read/write to all tables regardless of RLS. This is by design for backend but requires strict key management.

---

### Scenario 5: Duplicate Supabase Client (`server/supabase.js`) Falls Back to Anon Key

```javascript
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
```

| Risk | Assessment |
|------|------------|
| If `SUPABASE_SERVICE_ROLE_KEY` missing | Falls back to **anon key** (public, limited privileges) |
| Anon key privileges | Only public policies (approved products, active categories, etc.) |
| Current `.env` | Has service-role key → not triggered |
| Danger | If service-role key removed, backend silently degrades to anon access |
| Unused | No repository imports `server/supabase.js` (all use `../database/supabase.js`) |

**Verdict:** **Security anti-pattern** — silent fallback masks configuration errors. File should be removed or hardened.

---

### Scenario 6: `stock_movements` Table Without RLS

| Aspect | Finding |
|--------|---------|
| Table exists in schema | ✅ Yes (lines 342-353 in `SUPABASE_FINAL_SCHEMA.sql`) |
| RLS enabled | ❌ No — missing from both RLS files |
| Policies defined | ❌ None |
| Current backend access | MySQL only (not in Supabase yet) |
| Risk if deployed | **HIGH** — Service-role bypasses, but anon/authenticated would have full access if policies not added |

**Recommendation:** Add RLS enable + policies before deployment. At minimum: seller-scoped read (via product → seller), admin full access, no public access.

---

### Scenario 7: Admin Privilege Escalation via `current_user_is_admin()`

```sql
CREATE OR REPLACE FUNCTION current_user_is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  cid INT;
  role_val VARCHAR(20);
BEGIN
  cid := current_user_id();  -- Returns NULL if auth_id not mapped
  IF cid IS NULL THEN RETURN FALSE; END IF;
  SELECT role INTO role_val FROM users WHERE id = cid LIMIT 1;
  RETURN role_val = 'admin';
END;
$$ LANGUAGE plpgsql STABLE;
```

| Condition | Result |
|-----------|--------|
| `auth_id` NULL (current state) | Returns FALSE — admin policies **inactive** |
| `auth_id` mapped, user is admin | Returns TRUE — admin policies **active** |
| `auth_id` mapped, user not admin | Returns FALSE — admin policies **inactive** |

**Finding:** Admin policies **cannot function** until `users.auth_id` is populated for admin users. This is documented in prerequisites but is a deployment blocker.

---

## Summary of Critical Findings

| # | Finding | Severity | Impact |
|---|---------|----------|--------|
| 1 | RLS policies designed for Supabase Auth, but app uses HMAC cookies | **CRITICAL** | RLS ineffective until auth migration |
| 2 | `users.auth_id` column exists but **NULL for all users** | **CRITICAL** | Helper functions return NULL, all ownership policies inactive |
| 3 | Service-role key used by all backend repos → **RLS completely bypassed** | **HIGH** | RLS never enforced for API calls |
| 4 | `stock_movements` table has **no RLS enabled, no policies** | **HIGH** | Data exposure if deployed without policies |
| 5 | Duplicate `server/supabase.js` falls back to anon key silently | **MEDIUM** | Configuration errors masked, potential privilege drop |
| 6 | Admin policies non-functional without `auth_id` population | **MEDIUM** | Admin access broken in Supabase Auth flow |
| 7 | Seller policies for `product_specifications` only SELECT (no write) | **LOW** | Sellers can't manage specs via RLS if using direct access |
| 8 | Customer UPDATE on `orders` allows full row update | **LOW** | Should restrict to specific fields |
| 9 | No frontend Supabase client exists | **INFO** | Direct PostgREST access not possible currently |

---

## Recommendations

### Immediate (Before Any Supabase Deployment)
1. **Add RLS policies for `stock_movements`** — seller-scoped read, admin full, no public
2. **Remove or harden `server/supabase.js`** — eliminate VITE_* fallback
3. **Document that RLS is inactive** under current HMAC architecture

### Before Enabling Supabase Auth / Direct PostgREST Access
4. **Populate `users.auth_id`** for all existing users (UUID mapping)
5. **Implement Supabase Auth signup/login** alongside or replacing HMAC
6. **Migrate backend repositories** from service-role to anon + user JWT for RLS enforcement
7. **Test all helper functions** (`current_user_id`, `current_seller_id`, `current_user_is_admin`) with real auth mappings

### Security Hardening
8. **Rotate `SUPABASE_SERVICE_ROLE_KEY`** — currently in `.env` plaintext
9. **Add RLS policy validation tests** — verify each policy with pgTAP or similar
10. **Audit `orders` customer UPDATE policy** — restrict to allowed fields only

---

## Compliance with Project Rules

| Rule | Status |
|------|--------|
| No silent auth replacement | ✅ Audit only documents mismatch |
| No `auth.uid()` assumption | ✅ Explicitly identified as NULL |
| Common customer prices across sellers | ✅ Verified in products RLS (public approved read) |
| Seller-scoped inventory/payouts | ✅ Verified in inventory, seller_payouts, orders policies |
| RFQ excluded | ✅ Confirmed removed from cleaned RLS file |
| No credentials exposed | ✅ Report references key names only, not values |
| No MySQL/production route modification | ✅ Read-only audit |
| No SQL execution | ✅ Analysis only |
| No feature flag enablement | ✅ Not performed |

---

## Files Referenced

- `SUPABASE_FINAL_SCHEMA.sql` — 24-table schema definition
- `SUPABASE_RLS_POLICIES_CLEANED.sql` — 23-table RLS policies (RFQ removed)
- `supabase_phase4_rls_policies.sql` — 25-table RLS policies (includes RFQ)
- `server/database/supabase.js` — Primary service-role Supabase client
- `server/supabase.js` — Duplicate with VITE_* fallback (security risk)
- `server.js` — HMAC authentication middleware (`requireSeller`, `requireCustomer`, `requireAdmin`)
- `server/repositories/*.js` — 11 read-only repositories using service-role client
- `.env.example` — Environment variable template
- `PHASE_6_SCHEMA_DEPLOYMENT_REPORT.md` — Deployment blocker status
- `SUPABASE_STEP_1_SCHEMA_VERIFICATION.md` — Live schema verification (404s)
- `SUPABASE_CONNECTION_REPORT.md` — Connection verification report