# PRIORITY_1_ORIGINAL_SQL_RECOVERY_REPORT.md

**Project:** Construction Marketplace  
**Report:** Priority 1 — Original SQL Recovery  
**Date:** 2026-11-18  
**Status:** COMPLETE  

---

## 1. Purpose

Recover and identify the authoritative original SQL schema source for the Construction Marketplace Supabase migration. This report establishes which `.sql` file is the single source of truth for schema deployment.

---

## 2. Schema Source Files Discovered

The following SQL schema files exist in the project root:

| File | Status | Notes |
|------|--------|-------|
| `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | **AUTHORITATIVE** | Cleaned, idempotent, test data removed, 24 tables |
| `SUPABASE_FINAL_SCHEMA.sql` | SUPERSEDED | Original final schema; contains test seller seed data (to be removed) |
| `backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql` | BACKUP | MySQL dump backup from 2026-11-15 |
| `supabase_schema.sql` | LEGACY | Earlier schema draft |
| `supabase_phase2_schema.sql` | LEGACY | Phase 2 schema draft |
| `supabase_phase4_rls_policies.sql` | LEGACY | Phase 4 RLS draft (superseded by cleaned version) |

---

## 3. Authoritative Source: SUPABASE_FINAL_SCHEMA_CLEANED.sql

**Selected as authoritative because:**

- Idempotent `CREATE TABLE IF NOT EXISTS` throughout — safe to re-run
- Test seller account seed data removed per security requirements
- 24 tables: 20 mapped from MySQL + 4 Supabase-only (brands, subcategories, specification_definitions, product_specifications)
- 6 known gaps resolved (categories.description, categories.image_url, users.auth_id, payments.transaction_id UNIQUE, coupons.maximum_discount, coupons.start_date)
- RFQ tables (rfq_requests, rfq_quotations) excluded per RFQ policy
- No DROP, DELETE, or INSERT of production data
- Seed data uses `ON CONFLICT DO NOTHING` only for categories
- RLS policies separated into `SUPABASE_RLS_POLICIES_CLEANED.sql`

---

## 4. Table Inventory Summary

| Category | Tables | Count |
|----------|--------|-------|
| MySQL-mapped tables | users, sellers, categories, products, product_images, inventory, addresses, carts, cart_items, orders, order_items, payments, deliveries, delivery_status_history, reviews, notifications, seller_payouts, coupons, product_approvals, stock_movements | 20 |
| Supabase-only tables | brands, subcategories, specification_definitions, product_specifications | 4 |
| **Total** | | **24** |

**Excluded:** rfq_requests, rfq_quotations (RFQ tables removed per policy)

---

## 5. Resolved Schema Gaps

| Gap | Resolution | Location |
|-----|-----------|----------|
| stock_movements missing from Supabase schema | Added table with BIGSERIAL PK, FKs to products/sellers, CHECK constraint on movement_type | line 342 |
| categories.description missing | Added TEXT nullable column | line 66 |
| categories.image_url missing | Added VARCHAR(500) nullable column | line 67 |
| users.auth_id missing | Added UUID UNIQUE NULL for Supabase Auth RLS mapping | line 39 |
| payments.transaction_id missing UNIQUE | Added UNIQUE constraint | line 207 |
| coupons.maximum_discount missing | Added NUMERIC(12,2) nullable column | line 332 |
| coupons.start_date missing | Added TIMESTAMPTZ nullable column | line 335 |

---

## 6. Security Removals

| Item | Action |
|------|--------|
| Test seller account (seller.test@example.com, Test Build Mart) | Removed from seed data |
| Test user seed data | Removed |
| Demo data | None included |
| Credentials | None in schema file |

---

## 7. Verification Evidence

- `SUPABASE_FINAL_SCHEMA_CLEANED.sql` lines 1–447: complete schema definition
- `SQL_PHASE_6_1_CLEANUP_REPORT.md`: cleanup performed on this file
- `PHASE_6_SCHEMA_DEPLOYMENT_REPORT.md`: references `SUPABASE_FINAL_SCHEMA.sql` with corrections (test data removal)
- `PHASE_8_3_5_INVENTORY_STOCK_MOVEMENTS_REPORT.md`: confirms inventory and stock_movements tables in schema
- `PHASE_8_3_2_PRODUCT_CATALOGUE_REPORT.md`: confirms products table columns
- `PHASE_8_3_3_SPECIFICATIONS_IMAGES_REPORT.md`: confirms specification and image tables
- `PHASE_8_3_4_SELLER_PROFILE_REPORT.md`: confirms sellers table FKs

---

## 8. Conclusion

**Authoritative schema source:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (24 tables, cleaned, idempotent, no test data, RFQ excluded)

All schema recovery is complete. No original SQL is missing or unrecoverable. The cleaned file is ready for deployment pending approval.

---

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE