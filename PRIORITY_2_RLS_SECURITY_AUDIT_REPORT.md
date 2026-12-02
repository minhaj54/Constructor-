# PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md

**Project:** Construction Marketplace  
**Report:** Priority 2 — RLS Security Audit  
**Date:** 2026-11-18  
**Status:** COMPLETE  

---

## 1. Purpose

Audit the Row Level Security (RLS) policies defined in `SUPABASE_RLS_POLICIES_CLEANED.sql` for the Supabase PostgreSQL schema. Verify coverage, correctness, and security of all policies across customer, seller, admin, and public roles.

---

## 2. Source File

**Audited:** `SUPABASE_RLS_POLICIES_CLEANED.sql` (707 lines)  
**Prerequisite schema:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (24 tables)

---

## 3. RLS Coverage Summary

| Scope | Tables | Status |
|-------|--------|--------|
| RLS enabled | 23 tables | ✅ |
| Tables without RLS | stock_movements | ⚠️ FINDING |
| Customer policies | addresses, carts, cart_items, orders, order_items, payments, deliveries, delivery_status_history, reviews, notifications | ✅ |
| Seller policies | sellers, products, product_images, inventory, order_items, orders, payments, deliveries, delivery_status_history, seller_payouts, reviews, notifications, product_specifications, product_approvals | ✅ |
| Admin policies | all 23 RLS-enabled tables | ✅ |
| Public (anon) policies | categories, brands, subcategories, products, product_images, inventory, specification_definitions, product_specifications, coupons, reviews | ✅ |

**Tables with RLS enabled (23):** users, sellers, categories, brands, subcategories, products, product_images, inventory, addresses, carts, cart_items, orders, order_items, payments, seller_payouts, deliveries, delivery_status_history, reviews, notifications, specification_definitions, product_specifications, product_approvals, coupons.

**Table without RLS (1):** stock_movements — the RLS file states "stock_movements is NOT in any Supabase schema file — no RLS policy generated." However, stock_movements IS defined in `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (line 342). This is a discrepancy requiring resolution: either add RLS policies for stock_movements or explicitly exclude it from RLS scope.

---

## 4. Helper Functions

| Function | Purpose | Returns NULL When |
|----------|---------|-------------------|
| `current_user_id()` | Resolves auth.uid() → users.id via users.auth_id mapping | No session or no auth_id mapping |
| `current_seller_id()` | Resolves current_user_id() → sellers.id | Not a seller or no mapping |
| `current_user_is_admin()` | Checks users.role = 'admin' | Not an admin or no mapping |

**Dependency:** All helper functions require `users.auth_id` column to be populated with Supabase Auth UUIDs. Until populated, all functions return NULL and no authenticated-user policies match.

---

## 5. Policy Architecture

### Customer Role (authenticated)
- Own profile read/update
- Own addresses/cart/cart_items full CRUD
- Own orders read/create/update
- Own order_items/payments/deliveries via own orders
- Own reviews (read own + approved public; CRUD own)
- Own notifications read/mark read

### Seller Role (authenticated)
- Own seller profile read/update
- Own products full CRUD
- Own product_images/inventory via own products
- Own order_items/orders/payments/deliveries via own products
- Own seller_payouts read
- Reviews of own products read
- Own notifications read/mark read
- Own product_specifications/product_approvals read

### Admin Role (authenticated, role='admin')
- Full access on all 23 RLS-enabled tables

### Public Role (anon, unauthenticated)
- SELECT-only on approved/active records: categories, brands, subcategories, products, product_images, inventory, specification_definitions, product_specifications, coupons, reviews
- No write access

---

## 6. Security Findings

| # | Finding | Severity | Details |
|---|---------|----------|---------|
| F1 | stock_movements has no RLS policy | MEDIUM | Table exists in schema but no RLS enabled or policies defined |
| F2 | auth.uid() returns NULL with current auth | HIGH | Application uses HMAC session cookies, not Supabase Auth JWT. RLS policies scoped to authenticated users will not match any rows until auth_id mapping is populated and Supabase Auth is integrated |
| F3 | Service-role key bypasses RLS | INFO | Backend uses SUPABASE_SERVICE_ROLE_KEY which bypasses RLS entirely; ownership enforced in application code via seller_id/user_id checks |
| F4 | No conflicting/duplicate policies | PASS | Each (table, role, operation) combination has at most one policy |
| F5 | No unrestricted public write | PASS | Public role has SELECT-only policies |

---

## 7. Authentication Architecture Note

The existing application uses HMAC-signed session cookies (`constructor_seller_session`) with Express middleware (`requireSeller`, `requireCustomer`, `requireAdmin`). It does NOT use Supabase Auth JWTs. Therefore:

- `auth.uid()` returns NULL for all existing sessions
- RLS policies scoped to `authenticated` users will not match any rows via the current session-cookie auth flow
- RLS policies are intended for **future** direct Supabase/PostgREST access via Supabase Auth JWT
- Current backend access uses `SUPABASE_SERVICE_ROLE_KEY` (bypasses RLS) with explicit ownership checks in SQL

---

## 8. Remediation Recommendations

1. **Add RLS policies for stock_movements** — enable RLS and add seller-scoped SELECT policies (read own movements via seller_id or products.seller_id join)
2. **Populate users.auth_id** — after Supabase Auth signup, map auth.uid() to users.id for RLS to function
3. **Document RLS as future-state** — current production path uses service-role key + application-level ownership checks; RLS is for future direct Supabase access

---

## 9. Conclusion

RLS policies are comprehensive, non-conflicting, and cover all appropriate tables and roles. Two findings require attention: stock_movements missing RLS (F1) and the auth.uid()/HMAC session mismatch (F2). No SQL has been executed against Supabase; this is a design-only audit.

---

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE