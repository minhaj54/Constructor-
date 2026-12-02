# PRIORITY_5_SOURCE_DATA_AUDIT.md

**Project:** Construction Marketplace  
**Report:** Priority 5 — Source Data Audit  
**Date:** 2026-11-18  
**Status:** COMPLETE  

---

## 1. Purpose

Read-only audit of MySQL `construction_marketplace` source data. No data was modified. All 20 migration tables inspected for row counts, keys, NULLs, duplicates, formats, and relationships.

---

## 2. Connection Details

| Property | Value |
|----------|-------|
| Host | 127.0.0.1 |
| Port | 3306 |
| User | root |
| Database | construction_marketplace |
| Access | Read-only (SELECT queries only) |

---

## 3. Table-by-Table Audit

### 3.1 users (4 rows)

| Column | Type | Nullable | Key | NULLs | Sample |
|--------|------|----------|-----|-------|--------|
| id | int | NO | PRI | 0 | 1, 2, 3 |
| name | varchar | NO | - | 0 | RFQ Seller, RFQ Buyer, saquib |
| email | varchar | NO | UNI | 0 | seller.rfq.test@example.com, customer.rfq.test@example.com, saquibanwar112@gmail.com |
| password | varchar | NO | - | 0 | bcrypt $2b$12$, $2b$10$ |
| role | enum | YES | - | 0 | seller, customer, admin |
| created_at | timestamp | YES | - | 0 | 2026-11-08T16:01:32.000Z |

**PK:** id  
**FKs:** none  
**Duplicates:** 0  
**Password format:** bcrypt ($2b$10 and $2b$12, 60 chars)

### 3.2 categories (12 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| name | varchar | NO | - | 0 |
| slug | varchar | NO | UNI | 0 |
| description | text | YES | - | 10 |
| image_url | varchar | YES | - | 12 |
| status | enum | YES | - | 0 |
| created_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** none  
**Duplicates:** 0  
**Sample:** Cement, Steel & TMT, Paints (ids 1-3)

### 3.3 coupons (0 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| coupon_code | varchar | NO | UNI | 0 |
| discount_type | enum | NO | - | 0 |
| discount_value | decimal | NO | - | 0 |
| minimum_order_amount | decimal | YES | - | 0 |
| maximum_discount | decimal | YES | - | 0 |
| usage_limit | int | YES | - | 0 |
| used_count | int | YES | - | 0 |
| start_date | datetime | YES | - | 0 |
| expiry_date | datetime | YES | - | 0 |
| status | enum | YES | - | 0 |
| created_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** none  
**Duplicates:** N/A (0 rows)  
**Decimal fields:** discount_value, minimum_order_amount, maximum_discount

### 3.4 sellers (2 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| user_id | int | NO | UNI | 0 |
| business_name | varchar | NO | - | 0 |
| phone | varchar | YES | - | 0 |
| gst_number | varchar | YES | - | 0 |
| business_address | text | YES | - | 0 |
| status | enum | YES | - | 0 |
| created_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** user_id → users.id  
**Duplicates:** 0  
**Sample:** id=1 user_id=1 Rfq Build Mart; id=2 user_id=4 Test Business

### 3.5 addresses (0 rows)

**PK:** id  
**FKs:** user_id → users.id  
**Duplicates:** N/A (0 rows)

### 3.6 carts (0 rows)

**PK:** id  
**FKs:** user_id → users.id  
**Duplicates:** N/A (0 rows)

### 3.7 notifications (0 rows)

**PK:** id  
**FKs:** user_id → users.id  
**Duplicates:** N/A (0 rows)

### 3.8 orders (0 rows)

**PK:** id  
**FKs:** user_id → users.id  
**Duplicates:** N/A (0 rows)

### 3.9 products (4 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| seller_id | int | NO | MUL | 0 |
| category_id | int | NO | MUL | 0 |
| product_name | varchar | NO | - | 0 |
| slug | varchar | YES | UNI | 0 |
| sku | varchar | YES | UNI | 0 |
| description | text | YES | - | 0 |
| price | decimal | NO | - | 0 |
| discount_price | decimal | YES | - | 4 |
| stock_quantity | int | YES | - | 0 |
| unit | varchar | YES | - | 0 |
| min_order_quantity | int | YES | - | 0 |
| status | enum | YES | - | 0 |
| created_at | timestamp | YES | - | 0 |
| updated_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** seller_id → sellers.id, category_id → categories.id  
**Duplicates:** 0  
**Decimal fields:** price (360.00, 380.00, 390.00), discount_price (all NULL)  
**Sample:** OPC Cement 53 Grade (id=1, price=360.00, stock=500)

### 3.10 stock_movements (2 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | bigint | NO | PRI | 0 |
| product_id | int | NO | MUL | 0 |
| seller_id | int | NO | MUL | 0 |
| movement_type | enum | NO | - | 0 |
| previous_quantity | int | NO | - | 0 |
| new_quantity | int | NO | - | 0 |
| quantity_change | int | NO | - | 0 |
| reason | varchar | NO | - | 0 |
| reference | varchar | YES | - | 0 |
| created_at | timestamp | NO | - | 0 |

**PK:** id  
**FKs:** product_id → products.id, seller_id → sellers.id  
**Duplicates:** 0  
**Sample:** id=1 product_id=1 movement_type=in qty_change=2; id=2 product_id=1 movement_type=out qty_change=-2

### 3.11 product_images (2 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| product_id | int | NO | MUL | 0 |
| image_url | varchar | NO | - | 0 |
| is_primary | tinyint | YES | - | 0 |
| created_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** product_id → products.id  
**Duplicates:** 0  
**Sample:** id=1 product_id=3 url=https://example.com/images/verify-cement.jpg; id=2 product_id=5 url=https://example.com/images/verify-cement.jpg

**DATA INTEGRITY FINDING:** product_images id=2 references product_id=5, but only 4 products exist in source. Orphaned record.

### 3.12 inventory (4 rows)

| Column | Type | Nullable | Key | NULLs |
|--------|------|----------|-----|-------|
| id | int | NO | PRI | 0 |
| product_id | int | NO | UNI | 0 |
| available_quantity | int | YES | - | 0 |
| reserved_quantity | int | YES | - | 0 |
| low_stock_alert | int | YES | - | 0 |
| updated_at | timestamp | YES | - | 0 |

**PK:** id  
**FKs:** product_id → products.id  
**Duplicates:** 0  
**Sample:** id=1 product_id=1 avail=500 reserved=0 alert=10

### 3.13 cart_items (0 rows)

**PK:** id  
**FKs:** cart_id → carts.id, product_id → products.id  
**Duplicates:** N/A (0 rows)

### 3.14 reviews (0 rows)

**PK:** id  
**FKs:** user_id → users.id, product_id → products.id  
**Duplicates:** N/A (0 rows)

### 3.15 order_items (0 rows)

**PK:** id  
**FKs:** order_id → orders.id, product_id → products.id  
**Duplicates:** N/A (0 rows)

### 3.16 payments (0 rows)

**PK:** id  
**FKs:** order_id → orders.id  
**Duplicates:** N/A (0 rows)

### 3.17 deliveries (0 rows)

**PK:** id  
**FKs:** order_id → orders.id  
**Duplicates:** N/A (0 rows)

### 3.18 seller_payouts (0 rows)

**PK:** id  
**FKs:** seller_id → sellers.id, order_id → orders.id  
**Duplicates:** N/A (0 rows)

### 3.19 product_approvals (0 rows)

**PK:** id  
**FKs:** product_id → products.id, admin_id → users.id  
**Duplicates:** N/A (0 rows)

### 3.20 delivery_status_history (0 rows)

**PK:** id  
**FKs:** delivery_id → deliveries.id, changed_by → users.id  
**Duplicates:** N/A (0 rows)

---

## 4. RFQ Tables (Excluded)

| Table | Rows | Status |
|-------|------|--------|
| rfq_requests | 1 | EXCLUDED |
| rfq_quotations | 1 | EXCLUDED |

---

## 5. Data Format Observations

| Format Type | Detail |
|-------------|--------|
| Timestamps | ISO 8601 (e.g., 2026-11-08T16:01:32.000Z) |
| Decimals | 2 decimal places (e.g., 360.00, 380.00) |
| Password hashes | bcrypt $2b$10 / $2b$12, 60 characters |
| Booleans | MySQL TINYINT(1) (0/1) |
| Enums | VARCHAR with CHECK constraints on target |
| Binary columns | None |
| Text fields | description, business_address, review_text, delivery_notes, failure_reason, remarks, note, reason |

---

## 6. NULL Value Summary

| Table | Columns with NULLs | NULL Count |
|-------|-------------------|------------|
| users | role, created_at | 0, 0 |
| categories | description, image_url, status, created_at | 10, 12, 0, 0 |
| coupons | minimum_order_amount, maximum_discount, usage_limit, used_count, start_date, expiry_date, status, created_at | 0 (all, 0 rows) |
| sellers | phone, gst_number, business_address, status, created_at | 0, 0, 0, 0, 0 |
| products | slug, sku, description, discount_price, stock_quantity, unit, min_order_quantity, status, created_at, updated_at | 0, 0, 0, 4, 0, 0, 0, 0, 0, 0 |
| stock_movements | reference | 0 |
| product_images | is_primary, created_at | 0, 0 |
| inventory | available_quantity, reserved_quantity, low_stock_alert, updated_at | 0, 0, 0, 0 |

All NULL values are in nullable columns — expected and valid.

---

## 7. Duplicate Record Summary

| Table | Duplicate PK Records |
|-------|---------------------|
| All 20 tables | 0 |

No duplicate primary keys found in any table.

---

## 8. Foreign Key Relationships (22 total)

| Child Column | Parent Column | On Delete |
|-------------|--------------|-----------|
| sellers.user_id | users.id | CASCADE |
| products.seller_id | sellers.id | CASCADE |
| products.category_id | categories.id | CASCADE |
| product_images.product_id | products.id | CASCADE |
| inventory.product_id | products.id | CASCADE |
| stock_movements.product_id | products.id | RESTRICT |
| stock_movements.seller_id | sellers.id | RESTRICT |
| cart_items.cart_id | carts.id | CASCADE |
| cart_items.product_id | products.id | CASCADE |
| orders.user_id | users.id | (none) |
| order_items.order_id | orders.id | CASCADE |
| order_items.product_id | products.id | (none) |
| payments.order_id | orders.id | CASCADE |
| deliveries.order_id | orders.id | CASCADE |
| delivery_status_history.delivery_id | deliveries.id | CASCADE |
| delivery_status_history.changed_by | users.id | (none) |
| reviews.user_id | users.id | (none) |
| reviews.product_id | products.id | CASCADE |
| notifications.user_id | users.id | CASCADE |
| addresses.user_id | users.id | CASCADE |
| product_approvals.product_id | products.id | CASCADE |
| product_approvals.admin_id | users.id | (none) |
| seller_payouts.seller_id | sellers.id | (none) |
| seller_payouts.order_id | orders.id | (none) |

---

## 9. Data Integrity Findings

| # | Finding | Severity | Table(s) |
|---|---------|----------|----------|
| F1 | product_images.id=2 references product_id=5; only 4 products exist | MEDIUM | product_images |
| F2 | Users id=1,2 are RFQ test accounts (seller.rfq.test@example.com, customer.rfq.test@example.com) | INFO | users |
| F3 | Seller id=1 (Rfq Build Mart) is linked to RFQ test user id=1 | INFO | sellers |

---

## 10. Conclusion

Source data audit complete. 30 total data rows across 20 tables. No duplicate primary keys. All NULL values are in nullable columns. One orphaned record (product_images.id=2 → product_id=5) identified as a data integrity finding. Password hashes are bcrypt and will be preserved exactly. No MySQL data was modified.

---

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE