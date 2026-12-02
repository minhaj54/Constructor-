# PRIORITY 3 – Schema Table Inventory

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 3 – Schema Deployment Readiness (READ-ONLY validation/preparation)  
**Date:** 2026-11-18  
**Authoritative schema candidate:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (per `PRIORITY_1_ORIGINAL_SQL_RECOVERY_REPORT.md`)  
**RLS policy candidate:** `SUPABASE_RLS_POLICIES_CLEANED.sql` (per `PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md`)

> **Read-only notice:** No SQL executed against MySQL or Supabase. No schema/data modified. No production APIs or `USE_SUPABASE_DATABASE` changed. Counts below are verified from source SQL files, not live database introspection.

## 1. Inventory Summary

| Category | Expected (documented) | Verified in `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | Status |
|---|---:|---:|---|
| MySQL-mapped tables | 20 | 20 | MATCH |
| Supabase-only tables | 4 | 4 | MATCH |
| **Total tables** | **24** | **24** | **MATCH** |
| RFQ tables (`rfq_requests`, `rfq_quotations`) | 0 (excluded) | 0 | PASS (excluded; only comment mentions exclusion) |

**Table list (in definition order):** `users`, `sellers`, `categories`, `brands`, `subcategories`, `products`, `product_images`, `inventory`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `deliveries`, `delivery_status_history`, `reviews`, `notifications`, `specification_definitions`, `product_specifications`, `product_approvals`, `seller_payouts`, `coupons`, `stock_movements`.

## 2. Table Definitions (verified from cleaned schema)

Legend: PK = primary key, UQ = unique, FK = foreign key, NN = NOT NULL, DEF = default, CK = check. `SERIAL` provides identity/sequence semantics in PostgreSQL.

| # | Table | Source | Key columns / types (summary) | PK / identity | Notable constraints & defaults | FKs (ON DELETE/UPDATE) |
|---:|---|---|---|---|---|---|
| 1 | `users` | MySQL-mapped | `id SERIAL`, `auth_id UUID NULL`, `name VARCHAR(100) NN`, `email VARCHAR(254) NN`, `password VARCHAR(255) NN`, `role VARCHAR(20) NN`, `created_at/updated_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | `UNIQUE(auth_id)`, `UNIQUE(email)`, `CHECK role IN (customer,seller,admin)` | — |
| 2 | `sellers` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, `business_name VARCHAR(150) NN`, `phone VARCHAR(20) NN`, `gst_number VARCHAR(50)`, `business_address TEXT`, `status VARCHAR(20) NN DEF pending`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(user_id)`, `CHECK status IN (pending,approved,rejected)` | `user_id -> users(id)` ON DELETE CASCADE |
| 3 | `categories` | MySQL-mapped | `id SERIAL`, `name VARCHAR(100) NN`, `slug VARCHAR(120) NN`, `description TEXT`, `image_url VARCHAR(500)`, `status VARCHAR(20) NN DEF active`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(slug)`, `CHECK status IN (active,inactive)`; resolved gaps: `description`, `image_url` | — |
| 4 | `brands` | Supabase-only | `id SERIAL`, `name VARCHAR(150) NN`, `normalized_name VARCHAR(150) NN`, `slug VARCHAR(180) NN`, `logo_url TEXT`, `status VARCHAR(20) NN DEF active`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(normalized_name)`, `UNIQUE(slug)`, `CHECK status IN (active,inactive)` | — |
| 5 | `subcategories` | Supabase-only | `id SERIAL`, `category_id INT NN`, `name VARCHAR(150) NN`, `slug VARCHAR(180) NN`, `status VARCHAR(20) NN DEF active`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(category_id,name)`, `UNIQUE(category_id,slug)`, `UNIQUE(id,category_id)`, `CHECK status IN (active,inactive)` | `category_id -> categories(id)` ON DELETE RESTRICT |
| 6 | `products` | MySQL-mapped | `id SERIAL`, `seller_id INT NN`, `category_id INT NN`, `brand_id INT`, `subcategory_id INT`, `product_name VARCHAR(200) NN`, `slug VARCHAR(220)`, `sku VARCHAR(100) NN`, `description TEXT`, `price NUMERIC(12,2) NN`, `discount_price/mrp/effective_price NUMERIC(12,2)`, `stock_quantity INT NN DEF 0`, `unit VARCHAR(50) DEF pcs`, `min_order_quantity INT DEF 1`, `status VARCHAR(20) NN DEF approved`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(slug)`, `UNIQUE(sku)`, `CHECK status IN (pending,approved,rejected,inactive)`; common customer-facing pricing columns present (`price/discount_price/mrp/effective_price`) | `seller_id -> sellers(id)` ON DELETE CASCADE; `category_id -> categories(id)` ON DELETE CASCADE; `brand_id -> brands(id)` ON DELETE RESTRICT. **Note:** `subcategory_id` has no FK/consistency constraint to `subcategories` in this schema. |
| 7 | `product_images` | MySQL-mapped | `id SERIAL`, `product_id INT NN`, `image_url TEXT NN`, `is_primary BOOLEAN DEF FALSE`, `created_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | — | `product_id -> products(id)` ON DELETE CASCADE |
| 8 | `inventory` | MySQL-mapped | `id SERIAL`, `product_id INT NN`, `available_quantity INT NN DEF 0`, `reserved_quantity INT NN DEF 0`, `low_stock_alert INT NN DEF 10`, `updated_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | `UNIQUE(product_id)` (one inventory row per product) | `product_id -> products(id)` ON DELETE CASCADE |
| 9 | `addresses` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, address/name/phone fields, `address_type VARCHAR(20) DEF home`, `is_default BOOLEAN DEF FALSE`, `created_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | `CHECK address_type IN (home,office,other)` | `user_id -> users(id)` ON DELETE CASCADE |
| 10 | `carts` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(user_id)` | `user_id -> users(id)` ON DELETE CASCADE |
| 11 | `cart_items` | MySQL-mapped | `id SERIAL`, `cart_id INT NN`, `product_id INT NN`, `quantity INT NN DEF 1`, `added_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | `UNIQUE(cart_id,product_id)` | `cart_id -> carts(id)` ON DELETE CASCADE; `product_id -> products(id)` ON DELETE CASCADE |
| 12 | `orders` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, `order_number VARCHAR(50) NN`, amounts `NUMERIC`, `payment_status DEF pending`, `order_status DEF pending`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(order_number)`, CHECKs on `payment_status`/`order_status` | `user_id -> users(id)` (no ON DELETE specified) |
| 13 | `order_items` | MySQL-mapped | `id SERIAL`, `order_id INT NN`, `product_id INT NN`, `product_name VARCHAR(200) NN`, `quantity INT NN`, `unit_price/total_price NUMERIC(12,2) NN`, `created_at TIMESTAMPTZ` | `id` SERIAL PK | Seller-attributable via `product_id -> products.seller_id` | `order_id -> orders(id)` ON DELETE CASCADE; `product_id -> products(id)` (no ON DELETE) |
| 14 | `payments` | MySQL-mapped | `id SERIAL`, `order_id INT NN`, `transaction_id VARCHAR(150)`, `payment_method VARCHAR(50) NN`, `amount NUMERIC(12,2) NN`, `currency DEF INR`, `payment_status DEF pending`, `paid_at/created_at TIMESTAMPTZ` | `id` SERIAL PK | `UNIQUE(transaction_id)` (resolved gap), CHECKs on method/status | `order_id -> orders(id)` ON DELETE CASCADE |
| 15 | `deliveries` | MySQL-mapped | `id SERIAL`, `order_id INT NN`, agent/tracking fields, `delivery_status DEF pending`, dates/notes, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(order_id)`, `CHECK delivery_status` | `order_id -> orders(id)` ON DELETE CASCADE |
| 16 | `delivery_status_history` | MySQL-mapped | `id SERIAL`, `delivery_id INT NN`, `from_status/to_status VARCHAR(30)`, `changed_by INT NN`, `note TEXT`, `created_at TIMESTAMPTZ` | `id` SERIAL PK | — | `delivery_id -> deliveries(id)` ON DELETE CASCADE; `changed_by -> users(id)` (no ON DELETE) |
| 17 | `reviews` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, `product_id INT NN`, `rating INT NN`, title/text, `status DEF pending`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(user_id,product_id)`, `CHECK rating BETWEEN 1 AND 5`, `CHECK status` | `user_id -> users(id)` (no ON DELETE); `product_id -> products(id)` ON DELETE CASCADE |
| 18 | `notifications` | MySQL-mapped | `id SERIAL`, `user_id INT NN`, `notification_type/title/message NN`, refs, `is_read BOOLEAN DEF FALSE`, `created_at TIMESTAMPTZ` | `id` SERIAL PK | `CHECK notification_type IN (...)` | `user_id -> users(id)` ON DELETE CASCADE |
| 19 | `specification_definitions` | Supabase-only | `id SERIAL`, `category_id INT NN`, `spec_key/label NN`, unit, `value_type DEF text`, flags/sort, `status DEF active`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(category_id,spec_key)`, CHECKs on `value_type`/`status` | `category_id -> categories(id)` ON DELETE CASCADE |
| 20 | `product_specifications` | Supabase-only | `id SERIAL`, `product_id INT NN`, `specification_id INT`, `spec_key/label/value NN`, `unit`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(product_id,spec_key)` | `product_id -> products(id)` ON DELETE CASCADE; `specification_id -> specification_definitions(id)` ON DELETE SET NULL |
| 21 | `product_approvals` | MySQL-mapped | `id SERIAL`, `product_id INT NN`, `admin_id INT NN`, `status NN`, `remarks`, `reviewed_at TIMESTAMPTZ DEF CURRENT_TIMESTAMP` | `id` SERIAL PK | `CHECK status IN (approved,rejected)` | `product_id -> products(id)` ON DELETE CASCADE; `admin_id -> users(id)` (no ON DELETE) |
| 22 | `seller_payouts` | MySQL-mapped | `id SERIAL`, `seller_id INT NN`, `order_id INT NN`, `gross/commission/net NUMERIC NN`, `commission_rate/amount`, `payout_status DEF pending`, reference, `paid_at/created_at TIMESTAMPTZ` | `id` SERIAL PK | `CHECK payout_status IN (pending,processing,paid,failed)`; seller-specific financial records | `seller_id -> sellers(id)` (no ON DELETE); `order_id -> orders(id)` (no ON DELETE) |
| 23 | `coupons` | MySQL-mapped | `id SERIAL`, `coupon_code VARCHAR(50) NN`, `discount_type/value`, `min_order_amount DEF 0`, `maximum_discount`, limits/counts, `start_date/expiry_date`, `status DEF active`, timestamps TIMESTAMPTZ | `id` SERIAL PK | `UNIQUE(coupon_code)`, CHECKs on `discount_type`/`status`; resolved gaps: `maximum_discount`, `start_date` | — |
| 24 | `stock_movements` | MySQL-mapped | `id BIGSERIAL`, `product_id INT NN`, `seller_id INT NN`, `movement_type VARCHAR(20) NN`, qty fields INT NN, `reason VARCHAR(500) NN`, `reference`, `created_at TIMESTAMPTZ NN` | `id` BIGSERIAL PK | `CHECK movement_type IN (in,out,adjustment)`; preserves seller/product ownership context | `product_id -> products(id)` ON DELETE RESTRICT; `seller_id -> sellers(id)` ON DELETE RESTRICT |

## 3. Indexes (verified)

| Index | Table | Columns |
|---|---|---|
| `ix_products_category_status` | `products` | `(category_id, status)` |
| `ix_products_seller_status` | `products` | `(seller_id, status)` |
| `ix_orders_user_id` | `orders` | `(user_id)` |
| `ix_order_items_order_id` | `order_items` | `(order_id)` |
| `ix_payments_order_id` | `payments` | `(order_id)` |
| `ix_deliveries_order_id` | `deliveries` | `(order_id)` |
| `ix_reviews_product_id` | `reviews` | `(product_id)` |
| `ix_notifications_user_id` | `notifications` | `(user_id)` |
| `ix_stock_movements_product_created` | `stock_movements` | `(product_id, created_at)` |
| `ix_stock_movements_seller_created` | `stock_movements` | `(seller_id, created_at)` |
| `ix_inventory_product_id` | `inventory` | `(product_id)` |
| `ix_product_images_product_id` | `product_images` | `(product_id)` |
| `ix_cart_items_cart_id` | `cart_items` | `(cart_id)` |
| `ix_cart_items_product_id` | `cart_items` | `(product_id)` |

All indexed tables/columns exist in the schema. No unintended duplicate index names found.

## 4. Triggers & Functions

| Object | Type | Scope | Notes |
|---|---|---|---|
| `update_updated_at_column()` | Function (`CREATE OR REPLACE`, `plpgsql`) | Returns trigger setting `NEW.updated_at = CURRENT_TIMESTAMP` | Present in cleaned schema. |
| `trg_update_<table>_updated_at` (created in DO block) | BEFORE UPDATE triggers | `users, sellers, categories, brands, subcategories, products, inventory, orders, deliveries, reviews, specification_definitions, product_specifications, seller_payouts, coupons, carts, addresses` (16 tables) | DO block drops/recreates triggers idempotently (`DROP TRIGGER IF EXISTS` inside block). Preserves `updated_at` behavior; no data-destructive logic. |

**Tables without `updated_at` trigger in schema:** tables lacking `updated_at` or not listed (e.g. `order_items`, `payments`, `product_images`, `notifications`, `delivery_status_history`, `product_approvals`, `stock_movements`, `cart_items`) — consistent with their column definitions.

## 5. Seed Data (in schema file)

| Statement | Target | Conflict handling | Assessment |
|---|---|---|---|
| `INSERT INTO categories (...) VALUES (...)` (11 rows) | `categories` | `ON CONFLICT (slug) DO NOTHING` | Reference/lookup data; no users/products/orders/payments/test sellers inserted. |

**Excluded from cleaned schema:** test seller/user seed data (`seller.test@example.com`, `Test Build Mart`) — removed per P1/cleanup; only comments note removal. **RFQ tables/data:** not present.

## 6. RLS Integration Inventory (from `SUPABASE_RLS_POLICIES_CLEANED.sql`)

| Metric | Value |
|---|---:|
| Tables with `ENABLE ROW LEVEL SECURITY` | 23 |
| Total `CREATE POLICY` statements | 89 |
| Public (`anon`) write policies | 0 (SELECT-only public policies observed) |
| RFQ table references in RLS | 0 (comment-only mentions of RFQ removal) |

**Schema table without RLS enabled/policies:** `stock_movements` (present in schema, absent from RLS enable/policy set) — matches Priority 2 finding F1.

**RLS helper functions:** `current_user_id()`, `current_seller_id()`, `current_user_is_admin()` depend on `auth.uid()` and `users.auth_id` mapping (see Priority 2/auth notes).

## 7. Ownership & Separation Notes (schema-level)

- **Seller/product ownership:** `products.seller_id -> sellers.id`; `inventory.product_id -> products.id`; `stock_movements` carries both `product_id` and `seller_id` (RESTRICT deletes) — seller-specific inventory/movement records are separable.
- **Orders:** `orders.user_id -> users`; `order_items` link to `orders` and `products` (seller attribution derivable via product). `seller_payouts` are seller-specific (`seller_id`, `order_id`).
- **Common customer-facing pricing:** preserved on `products` (`price`, `discount_price`, `mrp`, `effective_price`).
- **Observation:** `products.subcategory_id` is defined but not FK-constrained to `subcategories` in this schema (potential integrity gap to track; not invented/fixed here).
