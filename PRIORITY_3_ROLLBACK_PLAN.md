# PRIORITY 3 – Rollback Plan

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 3 – Schema Deployment Readiness (READ-ONLY preparation)  
**Date:** 2026-11-18  

> **No SQL executed.** This is a rollback strategy for review. Any rollback execution requires explicit approval, appropriate backups, and coordination to avoid data loss. MySQL must remain untouched.

## 1. Rollback Principles

- **Prefer restore over manual drops** when data may exist (snapshot/PITR is safest and preserves consistency).
- **Schema-only deployment context:** if deployment occurs on an empty Supabase schema, object drops are feasible; if any production/user data has been written, dropping objects is destructive.
- **Idempotency:** cleaned schema/RLS scripts use `IF NOT EXISTS` / `CREATE OR REPLACE` / `DROP TRIGGER IF EXISTS` patterns in places, but rollback scripts must be run cautiously and in correct dependency order.
- **Scope separation:** rollback schema objects and RLS objects independently as needed; do not modify MySQL.

## 2. Triggers for Rollback (when to invoke)

| Trigger | Condition | Action |
|---|---|---|
| Pre-flight failure | Wrong target project, missing backup, blockers unresolved | Abort deployment; no changes. |
| Schema script failure | Error during `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | Stop; capture error; restore snapshot if partial state uncertain; otherwise remediate and rerun idempotent script in staging first. |
| Verification failure (post-schema) | Missing tables/FKs/indexes/triggers or unexpected objects | Do not proceed to RLS/data migration; restore or apply targeted fix only after review. |
| RLS script failure | Error during `SUPABASE_RLS_POLICIES_CLEANED.sql` | Drop/repair policies and helper functions (see §4) or restore snapshot. |
| Security/behavior failure | RLS blocks required access due to auth mismatch/misconfiguration, or `stock_movements` exposure deemed unacceptable | Disable/adjust RLS policies per approved fix; do not invent policies—follow reviewed change control. Restore snapshot if integrity unclear. |
| Data integrity/regression | Unexpected constraints, seed issues, or application incompatibility discovered | Halt cutover; keep MySQL primary; restore Supabase snapshot to pre-deployment state. |

## 3. Backup & Restore Strategy (preferred)

1. **Point-in-time / snapshot restore:** restore Supabase database to the backup taken immediately before deployment (recommended for any non-trivial or data-bearing state).
2. **Schema-only restore:** if only empty schema was applied, dropping created objects (reverse order) may be sufficient; validate no dependent data exists.
3. **Artifact preservation:** retain executed SQL files, checksums, timestamps, and verification outputs to support forensic review.
4. **MySQL:** no rollback needed (must not be modified); confirm application still points to MySQL when `USE_SUPABASE_DATABASE` is off.

## 4. Manual Rollback SQL (review-only, use with caution)

> Execute only if snapshot restore is not chosen and impact is understood. Order matters due to dependencies. Statements below are illustrative for objects created by the cleaned deployment candidates.

### 4.1 Rollback RLS (`SUPABASE_RLS_POLICIES_CLEANED.sql` artifacts)

```sql
-- Disable RLS (if needed) on tables enabled by cleaned RLS file
ALTER TABLE IF EXISTS public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sellers DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subcategories DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_images DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.addresses DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.carts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cart_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.seller_payouts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.deliveries DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.delivery_status_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.specification_definitions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_specifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_approvals DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.coupons DISABLE ROW LEVEL SECURITY;

-- Drop policies/functions created by RLS script (generate exact names from pg_policies if needed)
-- Example pattern:
-- DROP POLICY IF EXISTS <policy_name> ON public.<table>;
DROP FUNCTION IF EXISTS public.current_user_is_admin();
DROP FUNCTION IF EXISTS public.current_seller_id();
DROP FUNCTION IF EXISTS public.current_user_id();
```

**Note:** For a complete policy drop, enumerate `SELECT policyname, tablename FROM pg_policies WHERE schemaname='public';` and drop each explicitly.

### 4.2 Rollback Schema (`SUPABASE_FINAL_SCHEMA_CLEANED.sql` artifacts)

If and only if safe (no required data), drop in reverse dependency-aware order:

```sql
-- Triggers (created by DO block) and function
DROP TRIGGER IF EXISTS trg_update_users_updated_at ON public.users;
DROP TRIGGER IF EXISTS trg_update_sellers_updated_at ON public.sellers;
DROP TRIGGER IF EXISTS trg_update_categories_updated_at ON public.categories;
DROP TRIGGER IF EXISTS trg_update_brands_updated_at ON public.brands;
DROP TRIGGER IF EXISTS trg_update_subcategories_updated_at ON public.subcategories;
DROP TRIGGER IF EXISTS trg_update_products_updated_at ON public.products;
DROP TRIGGER IF EXISTS trg_update_inventory_updated_at ON public.inventory;
DROP TRIGGER IF EXISTS trg_update_orders_updated_at ON public.orders;
DROP TRIGGER IF EXISTS trg_update_deliveries_updated_at ON public.deliveries;
DROP TRIGGER IF EXISTS trg_update_reviews_updated_at ON public.reviews;
DROP TRIGGER IF EXISTS trg_update_specification_definitions_updated_at ON public.specification_definitions;
DROP TRIGGER IF EXISTS trg_update_product_specifications_updated_at ON public.product_specifications;
DROP TRIGGER IF EXISTS trg_update_seller_payouts_updated_at ON public.seller_payouts;
DROP TRIGGER IF EXISTS trg_update_coupons_updated_at ON public.coupons;
DROP TRIGGER IF EXISTS trg_update_carts_updated_at ON public.carts;
DROP TRIGGER IF EXISTS trg_update_addresses_updated_at ON public.addresses;

DROP FUNCTION IF EXISTS public.update_updated_at_column();

-- Tables: children/dependents before parents
DROP TABLE IF EXISTS public.stock_movements;
DROP TABLE IF EXISTS public.delivery_status_history;
DROP TABLE IF EXISTS public.deliveries;
DROP TABLE IF EXISTS public.payments;
DROP TABLE IF EXISTS public.seller_payouts;
DROP TABLE IF EXISTS public.order_items;
DROP TABLE IF EXISTS public.orders;
DROP TABLE IF EXISTS public.cart_items;
DROP TABLE IF EXISTS public.carts;
DROP TABLE IF EXISTS public.product_specifications;
DROP TABLE IF EXISTS public.specification_definitions;
DROP TABLE IF EXISTS public.product_approvals;
DROP TABLE IF EXISTS public.product_images;
DROP TABLE IF EXISTS public.inventory;
DROP TABLE IF EXISTS public.reviews;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.addresses;
DROP TABLE IF EXISTS public.products;
DROP TABLE IF EXISTS public.subcategories;
DROP TABLE IF EXISTS public.brands;
DROP TABLE IF EXISTS public.coupons;
DROP TABLE IF EXISTS public.sellers;
DROP TABLE IF EXISTS public.categories;
DROP TABLE IF EXISTS public.users CASCADE; -- CASCADE only if intentionally removing all dependents; prefer explicit order above
```

**Warning:** `CASCADE` can drop dependent objects beyond intended scope. Prefer explicit ordered drops and snapshot restore. If `users` is dropped last as listed, `CASCADE` should be unnecessary.

## 5. Post-Rollback Validation

- Confirm application reads/writes continue against MySQL with `USE_SUPABASE_DATABASE` disabled.
- Verify Supabase schema state matches intended baseline (empty or pre-deployment snapshot).
- Document incident, root cause, and corrective actions before any retry.
- Re-run Priority 3 readiness checks after modifications to SQL artifacts.

## 6. Constraints & Non-actions

- No rollback action may modify MySQL schema/data.
- No secrets/keys may be exposed in logs or reports.
- Do not deploy or enable Supabase in production as part of rollback unless separately approved.
