# PHASE_6_DATABASE_MAPPING.md

**Project:** Constructor Marketplace  
**Phase:** 6 — Customers, Support, Notifications & Coupons Management  
**Date:** 2026-11-19  
**Database:** MySQL `construction_marketplace`  
**Note:** Read-only inspection. No ALTER/CREATE TABLE executed. All mappings verified against live schema via `DESCRIBE`.

---

## 1. Existing Tables Supporting Phase 6

### `users` — Customer accounts (4 rows)

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Customer ID |
| name | varchar(100) | NO | | Customer name (listing/profile) |
| email | varchar(150) | NO | UNI | Customer email (listing/search/profile) |
| password | varchar(255) | NO | | Not exposed (auth only) |
| role | enum('customer','seller','admin') | YES | default 'customer' | Filter `role='customer'` for customer list |
| created_at | timestamp | YES | default CURRENT_TIMESTAMP | Registration date filter & display |

**Gap:** No `status`/`is_active`/`is_blocked` column. Customer activate/deactivate/block cannot be implemented without schema change.

### `coupons` — Coupon management (0 rows) — FULL SUPPORT

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Coupon ID |
| coupon_code | varchar(50) | NO | UNI | Coupon code (create/read/update/validate) |
| discount_type | enum('percentage','fixed') | NO | | Discount type |
| discount_value | decimal(10,2) | NO | | Discount amount/percentage |
| minimum_order_amount | decimal(12,2) | YES | default 0.00 | Min order validation |
| maximum_discount | decimal(12,2) | YES | | Cap on discount |
| usage_limit | int | YES | | Max total uses |
| used_count | int | YES | default 0 | Times used (read-only) |
| start_date | datetime | YES | | Coupon valid from |
| expiry_date | datetime | YES | | Coupon expires |
| status | enum('active','inactive') | YES | default 'active' | Activate/deactivate |
| created_at | timestamp | YES | default CURRENT_TIMESTAMP | Created display |

### `notifications` — Notification management (0 rows) — CORE SUPPORT

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Notification ID |
| user_id | int | NO | MUL | FK -> users.id (customer/seller/admin target) |
| notification_type | enum('order','product','payment','delivery','system') | NO | | Category |
| title | varchar(200) | NO | | Notification title |
| message | text | NO | | Notification body |
| reference_id | int | YES | | Related order/payment/delivery id |
| reference_type | varchar(50) | YES | | Type of reference |
| is_read | tinyint(1) | YES | default 0 | Read/unread toggle |
| created_at | timestamp | YES | default CURRENT_TIMESTAMP | Created display |

**Gaps:** No `language`, `delivery_status`, or template columns. `language` hardcoded to `'en'` in UI.

### `orders` — Customer order history (0 rows)

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Order ID |
| user_id | int | NO | MUL | FK -> users.id (customer orders) |
| order_number | varchar(50) | NO | UNI | Order reference |
| total_amount | decimal(12,2) | NO | | Order total |
| payment_status | enum('pending','paid','failed','refunded') | YES | | Payment state |
| order_status | enum('pending','confirmed','processing','shipped','delivered','cancelled') | YES | | Order state |
| created_at | timestamp | YES | | Order date |
| updated_at | timestamp | YES | | Last update |

### `order_items` — Order line items (0 rows)

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Item ID |
| order_id | int | NO | MUL | FK -> orders.id |
| product_id | int | NO | MUL | FK -> products.id |
| product_name | varchar(200) | NO | | Product name snapshot |
| quantity | int | NO | | Qty |
| unit_price | decimal(12,2) | NO | | Unit price |
| total_price | decimal(12,2) | NO | | Line total |
| created_at | timestamp | YES | | Created |

### `addresses` — Customer contact info (0 rows)

| Column | Type | Null | Key | Phase 6 Use |
|--------|------|------|-----|-------------|
| id | int | NO | PK | Address ID |
| user_id | int | NO | MUL | FK -> users.id |
| full_name | varchar(150) | NO | | Contact name |
| phone | varchar(15) | NO | | Contact phone |
| address_type | enum('home','office','other') | YES | default 'home' | Address type |
| house_number | varchar(100) | YES | | House/flat |
| street_address | text | NO | | Street |
| landmark | varchar(150) | YES | | Landmark |
| city | varchar(100) | NO | | City |
| state | varchar(100) | NO | | State |
| pincode | varchar(10) | NO | | Pincode |
| is_default | tinyint(1) | YES | default 0 | Default address |
| created_at | timestamp | YES | | Created |

---

## 2. Feature → Table/Column Mapping

### Module 1 — Customer Management

| Feature | Table(s) | Column(s) | API |
|---------|----------|-----------|-----|
| Customer listing | users | id, name, email, role, created_at | GET /api/admin/customers |
| Customer search | users | name, email | GET /api/admin/customers?q= |
| Filter by registration date | users | created_at | GET /api/admin/customers?from=&to= |
| Customer profile details | users | id, name, email, role, created_at | GET /api/admin/customers/:id |
| Customer contact information | addresses | user_id, full_name, phone, city, state, pincode, ... | GET /api/admin/customers/:id |
| Customer order history | orders, order_items | user_id, order_number, total_amount, order_status, created_at | GET /api/admin/customers/:id |
| Filter by status | — | — | ❌ No column (gap) |
| Activate/deactivate | — | — | ❌ No status column (gap) |
| Block/unblock | — | — | ❌ No status column (gap) |
| Customer activity history | — | — | ❌ No activity_log table (gap) |

### Module 2 — Customer Support

| Feature | Table(s) | Column(s) | API |
|---------|----------|-----------|-----|
| All support features | — | — | ❌ No `support_tickets` table (gap) |

Proposed schema: see PHASE_6_PENDING_ISSUES.md §2.

### Module 3 — Notification Management

| Feature | Table(s) | Column(s) | API |
|---------|----------|-----------|-----|
| Notification listing | notifications | id, user_id, notification_type, title, message, is_read, created_at | GET /api/admin/notifications |
| Search | notifications | title, message | GET /api/admin/notifications?q= |
| Filter by type | notifications | notification_type | GET /api/admin/notifications?type= |
| Filter by read/unread | notifications | is_read | GET /api/admin/notifications?isRead= |
| Read/unread toggle | notifications | is_read | PATCH /api/admin/notifications/:id |
| Compose notification | notifications | user_id, notification_type, title, message, reference_id, reference_type | POST /api/admin/notifications |
| Edit notification | notifications | title, message, is_read | PATCH /api/admin/notifications/:id |
| Delete notification | notifications | id | DELETE /api/admin/notifications/:id |
| Language (EN/HI) | — | — | ⚠️ UI i18n only; no DB column |
| Templates | — | — | ❌ No templates table (gap) |
| Delivery status | — | — | ❌ No delivery_status column (gap) |
| Preferences | — | — | ❌ No preferences table (gap) |

### Module 4 — Coupon Management

| Feature | Table(s) | Column(s) | API |
|---------|----------|-----------|-----|
| List coupons | coupons | all columns | GET /api/admin/coupons |
| Search | coupons | coupon_code | GET /api/admin/coupons?q= |
| Filter by status | coupons | status | GET /api/admin/coupons?status= |
| Coupon details | coupons | all columns | GET /api/admin/coupons/:id |
| Create coupon | coupons | coupon_code, discount_type, discount_value, minimum_order_amount, maximum_discount, usage_limit, start_date, expiry_date, status | POST /api/admin/coupons |
| Edit coupon | coupons | all updatable columns | PATCH /api/admin/coupons/:id |
| Activate/deactivate | coupons | status | PATCH /api/admin/coupons/:id |
| Delete coupon (safe) | coupons | id, used_count | DELETE /api/admin/coupons/:id |
| Server-side validation | coupons | all + orderAmount param | POST /api/admin/coupons/validate |
| Per-customer usage limit | — | — | ❌ No column/table (gap) |
| Coupon usage history | — | — | ❌ No `coupon_usage_history` table (gap) |
| Double-discount prevention | orders | — | ❌ No `orders.coupon_code` column (gap) |

### Module 5 — Admin Dashboard Summary

| Card | Table(s) | Query | API |
|------|----------|-------|-----|
| Total Customers | users | `COUNT(*) WHERE role='customer'` | GET /api/admin/dashboard/summary |
| Active Customers | users | `COUNT(*) WHERE role='customer'` | GET /api/admin/dashboard/summary |
| Blocked Customers | — | — | 0 (no status column) |
| Open Support Tickets | — | — | 0 (no table) |
| Resolved Tickets | — | — | 0 (no table) |
| Total Notifications | notifications | `COUNT(*)` | GET /api/admin/dashboard/summary |
| Active Coupons | coupons | `COUNT(*) WHERE status='active'` | GET /api/admin/dashboard/summary |
| Coupon Usage | coupons | `SUM(used_count)` | GET /api/admin/dashboard/summary |

---

## 3. Tables NOT Modified

The following existing tables were inspected but not changed: `users`, `coupons`, `notifications`, `orders`, `order_items`, `addresses`, `products`, `sellers`, `cart_items`, `carts`, `payments`, `deliveries`, `delivery_status_history`, `reviews`, `product_approvals`, `product_images`, `inventory`, `stock_movements`, `categories`, `brands`, `subcategories`, `seller_payouts`, `rfq_requests`, `rfq_quotations`.

No ALTER TABLE, CREATE TABLE, DROP TABLE, TRUNCATE, or DELETE on existing records was executed.

---

**(End of report)**
