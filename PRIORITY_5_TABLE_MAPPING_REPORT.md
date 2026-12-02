# PRIORITY_5_TABLE_MAPPING_REPORT.md

**Project:** Construction Marketplace  
**Report:** Priority 5 — Table Mapping  
**Date:** 2026-11-18  
**Status:** COMPLETE  

---

## 1. Purpose

Verify the mapping between MySQL source tables and Supabase PostgreSQL target tables. Confirm counts, column mappings, and exclusions.

---

## 2. Table Count Verification

| Category | Count | Tables |
|----------|-------|--------|
| MySQL tables in database | 22 | users, sellers, categories, products, product_images, inventory, addresses, carts, cart_items, orders, order_items, payments, deliveries, delivery_status_history, reviews, notifications, seller_payouts, coupons, product_approvals, stock_movements, rfq_requests, rfq_quotations |
| Tables configured for migration | 20 | All except rfq_requests, rfq_quotations |
| Supabase target tables (schema) | 24 | 20 MySQL-mapped + 4 Supabase-only |
| Supabase-only tables (not migrated) | 4 | brands, subcategories, specification_definitions, product_specifications |
| Excluded from migration | 2 | rfq_requests, rfq_quotations |

**Verification:** 20 MySQL-mapped tables + 4 Supabase-only tables = 24 total in target schema. Matches expected counts.

---

## 3. Table Mapping Details

### 3.1 1:1 Column Mapping (19 tables)

All tables except `deliveries` use `columnMap: null` (1:1 mapping). Source column names match target column names exactly.

| MySQL Table | Supabase Table | Conflict Column | Rows |
|-------------|---------------|-----------------|------|
| users | users | id | 4 |
| categories | categories | id | 12 |
| coupons | coupons | id | 0 |
| sellers | sellers | id | 2 |
| addresses | addresses | id | 0 |
| carts | carts | id | 0 |
| notifications | notifications | id | 0 |
| orders | orders | id | 0 |
| products | products | id | 4 |
| stock_movements | stock_movements | id | 2 |
| payments | payments | id | 0 |
| product_images | product_images | id | 2 |
| inventory | inventory | product_id | 4 |
| cart_items | cart_items | id | 0 |
| reviews | reviews | id | 0 |
| order_items | order_items | id | 0 |
| product_approvals | product_approvals | id | 0 |
| delivery_status_history | delivery_status_history | id | 0 |

### 3.2 Column Renames (deliveries table only)

| MySQL Column | Supabase Column | Reason |
|-------------|-----------------|--------|
| delivery_partner | delivery_agent_name | Name differs |
| delivery_phone | delivery_agent_phone | Name differs |
| tracking_id | tracking_number | Name differs |
| estimated_delivery | estimated_delivery_date | Name differs |

**MySQL deliveries table rows:** 0  
**Supabase deliveries table:** exists, ready for migration

---

## 4. Type Mapping

| MySQL Type | Supabase Type | Conversion | Risk |
|------------|--------------|------------|------|
| INT / SERIAL | INT / SERIAL | Passed through | None |
| BIGINT | BIGSERIAL | Passed through | None |
| VARCHAR(n) | VARCHAR(n) | Passed through | None |
| TEXT | TEXT | Passed through | None |
| DECIMAL(p,s) | NUMERIC(p,s) | Passed through | None |
| TINYINT(1) | BOOLEAN | 0→false, 1→true | None |
| ENUM | VARCHAR + CHECK | Passed as string | None |
| TIMESTAMP / DATETIME | TIMESTAMPTZ | Date → ISO 8601 string | None |
| DATE | DATE | Passed through | None |
| VARCHAR(255) (bcrypt hash) | VARCHAR(255) | Passed through unchanged | None |

**Boolean columns by table:**
- addresses: is_default
- product_images: is_primary
- notifications: is_read

**Timestamp columns:** created_at, updated_at, paid_at, reviewed_at, added_at, estimated_delivery_date, dispatched_at, delivered_at (table-specific)

---

## 5. Unique Constraint Mapping

| Table | MySQL UNIQUE | Supabase UNIQUE | Upsert Conflict Column |
|-------|-------------|-----------------|----------------------|
| users | email | email | id |
| sellers | user_id | user_id | id |
| categories | slug | slug | id |
| products | slug, sku | slug, sku | id |
| inventory | product_id | product_id | product_id |
| carts | user_id | user_id | id |
| cart_items | (cart_id, product_id) | (cart_id, product_id) | id |
| orders | order_number | order_number | id |
| payments | transaction_id | transaction_id | id |
| reviews | (user_id, product_id) | (user_id, product_id) | id |
| deliveries | order_id | order_id | id |

---

## 6. Excluded Tables

| Table | MySQL Rows | Exclusion Reason |
|-------|-----------|-----------------|
| rfq_requests | 1 | RFQ tables excluded per RFQ policy |
| rfq_quotations | 1 | RFQ tables excluded per RFQ policy |

---

## 7. Supabase-Only Tables (Not Migrated)

| Table | Purpose | Source |
|-------|---------|--------|
| brands | Product brands | No MySQL equivalent |
| subcategories | Product subcategories | No MySQL equivalent |
| specification_definitions | Spec definitions | No MySQL equivalent |
| product_specifications | Product specs | No MySQL equivalent |

These tables exist in the Supabase schema but have no MySQL source data. They are not part of the migration.

---

## 8. Mapping Verification Checklist

| Check | Status |
|-------|--------|
| 20 MySQL tables mapped to 20 Supabase tables | PASS |
| 4 Supabase-only tables identified (not migrated) | PASS |
| 2 RFQ tables excluded | PASS |
| Column renames identified (deliveries only) | PASS |
| Type mappings verified (no incompatibilities) | PASS |
| Unique constraints mapped | PASS |
| Upsert conflict columns configured | PASS |
| No fake/test records in mapping | PASS |

---

## 9. Conclusion

Table mapping verified: 20 MySQL tables → 20 Supabase tables with 1:1 column mapping (except deliveries column renames). 4 Supabase-only tables exist but have no source data. 2 RFQ tables excluded. All mappings verified correct.

---

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE