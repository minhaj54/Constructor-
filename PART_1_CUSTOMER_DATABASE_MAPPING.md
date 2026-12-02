# PART 1 — CUSTOMER DATABASE MAPPING

**Project:** Construction Marketplace  
**Date:** 2026-11-19

---

## Customer-Relevant Tables (MySQL Production)

| Table | Customer-Facing | Fields Used | Status |
|-------|-----------------|-------------|--------|
| `users` | ✅ (role='customer') | id, name, email, password, role | No customer auth implemented |
| `products` | ✅ | id, product_name, price, discount_price, mrp, stock_quantity, status, category_id, seller_id | Read-only via `/api/products` |
| `categories` | ✅ | id, name, slug, status | Read-only via `/api/categories` |
| `product_images` | ✅ | product_id, image_url, is_primary | Joined in product query |
| `inventory` | ✅ | product_id, available_quantity | Joined in product query |
| `orders` | ❌ | No customer API | Schema exists, not exposed |
| `order_items` | ❌ | No customer API | Schema exists, not exposed |
| `payments` | ❌ | No customer API | Schema exists, not exposed |
| `deliveries` | ❌ | No customer API | Schema exists, not exposed |
| `addresses` | ❌ | No customer API | Schema exists, not exposed |
| `carts` | ❌ | No customer API | Schema exists, not exposed |
| `cart_items` | ❌ | No customer API | Schema exists, not exposed |
| `reviews` | ⚠️ | Schema exists; public read of approved reviews | No customer review submission API |
| `coupons` | ⚠️ | Schema exists; admin manages | No customer coupon application API |
| `notifications` | ❌ | No customer delivery | Schema exists, not exposed |

## Supabase Schema (Migration Target — Not Deployed)

24 tables in `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (same structure as MySQL + 4 Supabase-only: brands, subcategories, specification_definitions, product_specifications).

## Key Observations

1. **No customer auth tables populated** — `users` has 4 rows (likely test/admin/seller accounts), no customer registration flow
2. **Cart is client-side only** — localStorage, no DB persistence
3. **Orders table exists but unused** — 0 rows, no creation API
4. **Reviews table exists** — 0 rows, no submission API
5. **Addresses table exists** — 0 rows, no CRUD API
6. **Coupons table exists** — 0 rows, no customer application

## Business Logic in Database

| Rule | Enforced? | Where |
|------|-----------|-------|
| Product approval required | ✅ | `products.status` CHECK constraint + admin approval |
| Unique product slug/SKU | ✅ | UNIQUE constraints |
| Inventory per product | ✅ | `inventory.product_id` UNIQUE |
| Order number unique | ✅ | `orders.order_number` UNIQUE |
| Review one per user/product | ✅ | `reviews(user_id, product_id)` UNIQUE |
| Stock movement audit | ✅ | `stock_movements` table with FKs |

(End of database mapping)