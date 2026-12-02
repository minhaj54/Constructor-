# Phase 1 Schema Audit Report

**Project Name:** Constructor Marketplace  
**Date:** November 17, 2026  
**Supabase Project URL:** `https://odnhclwebingjqgefogz.supabase.co`  
**Primary Database Stack:** MySQL (`construction_marketplace`)  
**Audit Mode:** Read-Only (no schema modifications, no data writes)

---

## Executive Summary

This Phase 1 audit performs a read-only comparison between the live Supabase PostgreSQL instance, the existing MySQL operational database (`construction_marketplace`), and the schema definitions in `supabase_schema.sql` (Phase 1) and `supabase_phase2_schema.sql` (Phase 2).

**Critical Finding:** Zero tables exist in the live Supabase instance. All 25+ expected tables return HTTP `404 Not Found` via the PostgREST REST API. The Supabase project is reachable and responsive, but no tables have been materialized. The existing MySQL database remains the sole operational data store for the Express backend.

**Environment:** `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are configured in `.env`. `SUPABASE_SERVICE_ROLE_KEY` is NOT configured, preventing direct PostgreSQL connection and `information_schema` introspection.

---

## 1. Environment & Credentials Inspection

| Item | Value | Status |
|------|-------|--------|
| `SUPABASE_URL` | `https://odnhclwebingjqgefogz.supabase.co` | PASS |
| `SUPABASE_PUBLISHABLE_KEY` | Configured (`sb_publishable_...`) | PASS |
| `SUPABASE_SERVICE_ROLE_KEY` | NOT configured in `.env` | FAIL |
| `VITE_SUPABASE_URL` | Configured | PASS |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Configured | PASS |

**Notes:** `server/supabase.js` falls back to `VITE_SUPABASE_ANON_KEY` when `SUPABASE_SERVICE_ROLE_KEY` is missing. No service role privileges are available for schema introspection.

---

## 2. Live Supabase API Connectivity

| Check | Method | Result | Status |
|-------|--------|--------|--------|
| HTTPS reachability | GET `https://odnhclwebingjqgefogz.supabase.co/` | Responsive | PASS |
| PostgREST endpoint | GET `/rest/v1/` with apikey + Authorization | Reachable | PASS |
| Table existence (sample: users) | GET `/rest/v1/users?limit=1` | HTTP 404 PGRST205 | FAIL |
| `information_schema` access | GET `/rest/v1/information_schema.tables` | HTTP 404 PGRST205 | BLOCKED |

**Notes:** All table queries return `PGRST205: Could not find the table 'public.<table>' in the schema cache`. Catalog/metadata introspection is inaccessible without direct PostgreSQL connection and service role privileges.

---

## 3. Table-by-Table Audit

Tables are evaluated across four dimensions:
- **Phase 1 Schema** (`supabase_schema.sql`): Defined?
- **Phase 2 Schema** (`supabase_phase2_schema.sql`): Defined?
- **MySQL** (`construction_marketplace`): Exists?
- **Live Supabase**: Exists (HTTP 200)?

### Core Tables

| Table | Phase 1 Schema | Phase 2 Schema | MySQL | Live Supabase | Status |
|-------|---------------|----------------|-------|---------------|--------|
| `users` | YES | YES | YES | 404 | FAIL |
| `sellers` | YES | YES | YES | 404 | FAIL |
| `categories` | YES | YES | YES | 404 | FAIL |
| `products` | YES | YES | YES | 404 | FAIL |
| `product_images` | YES | YES | YES | 404 | FAIL |
| `inventory` | YES | YES | YES | 404 | FAIL |

### Extended Tables (Phase 2 Only)

| Table | Phase 1 Schema | Phase 2 Schema | MySQL | Live Supabase | Status |
|-------|---------------|----------------|-------|---------------|--------|
| `brands` | NO | YES | NO | 404 | FAIL |
| `subcategories` | NO | YES | NO | 404 | FAIL |
| `addresses` | NO | YES | YES | 404 | FAIL |
| `carts` | NO | YES | YES | 404 | FAIL |
| `cart_items` | NO | YES | YES | 404 | FAIL |
| `orders` | NO | YES | YES | 404 | FAIL |
| `order_items` | NO | YES | YES | 404 | FAIL |
| `payments` | NO | YES | YES | 404 | FAIL |
| `deliveries` | NO | YES | YES | 404 | FAIL |
| `delivery_status_history` | NO | YES | YES | 404 | FAIL |
| `reviews` | NO | YES | YES | 404 | FAIL |
| `notifications` | NO | YES | YES | 404 | FAIL |
| `specification_definitions` | NO | YES | NO | 404 | FAIL |
| `product_specifications` | NO | YES | NO | 404 | FAIL |
| `product_approvals` | NO | YES | YES | 404 | FAIL |
| `seller_payouts` | NO | YES | YES | 404 | FAIL |
| `coupons` | NO | YES | YES | 404 | FAIL |
| `rfq_requests` | NO | YES | YES | 404 | FAIL |
| `rfq_quotations` | NO | YES | YES | 404 | FAIL |

### MySQL-Only Tables (Not in Any Supabase Schema)

| Table | Phase 1 Schema | Phase 2 Schema | MySQL | Live Supabase | Status |
|-------|---------------|----------------|-------|---------------|--------|
| `stock_movements` | NO | NO | YES | N/A | NOT TESTED |

---

## 4. Schema Definition Coverage

### Tables Defined in `supabase_schema.sql` (Phase 1)

Six tables defined: `users`, `sellers`, `categories`, `products`, `product_images`, `inventory`.

**Status:** All six are FAIL in live Supabase (HTTP 404). None materialized.

### Tables Defined in `supabase_phase2_schema.sql` (Phase 2)

Twenty-five tables defined including all Phase 1 tables plus `brands`, `subcategories`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `deliveries`, `delivery_status_history`, `reviews`, `notifications`, `specification_definitions`, `product_specifications`, `product_approvals`, `seller_payouts`, `coupons`, `rfq_requests`, `rfq_quotations`.

**Status:** All twenty-five are FAIL in live Supabase (HTTP 404). None materialized.

### Tables Missing from All Supabase Schema Files

| Table | Exists in MySQL | Status |
|-------|----------------|--------|
| `stock_movements` | YES | NOT TESTED (not defined in any Supabase schema) |

---

## 5. Column-Level Comparison

Column-level verification was **BLOCKED** for all tables because:
1. No tables exist in live Supabase (all return 404)
2. `information_schema` and `pg_catalog` are inaccessible via PostgREST without service role privileges
3. `SUPABASE_SERVICE_ROLE_KEY` is not configured in `.env`

Column-level comparison can only be performed by reading the schema definition files statically (no live Supabase data available).

---

## 6. Data-Type & Dialect Differences (Static Comparison)

| Aspect | MySQL (`construction_marketplace`) | Supabase PostgreSQL (schema files) | Status |
|--------|-----------------------------------|-----------------------------------|--------|
| Primary keys | `INT AUTO_INCREMENT` | `SERIAL PRIMARY KEY` | Dialect difference (expected) |
| Timestamps | `DATETIME DEFAULT CURRENT_TIMESTAMP` | `TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP` | Dialect difference (expected) |
| Enum/CHECK | VARCHAR + CHECK constraints | Native CHECK constraints | Equivalent |
| Auto-increment | `AUTO_INCREMENT` | `SERIAL` | Dialect difference (expected) |
| Boolean | TINYINT/BOOLEAN | `BOOLEAN` | Equivalent |
| Decimal/Price | `DECIMAL(12,2)` | `NUMERIC(12,2)` | Equivalent |
| Text | `TEXT` | `TEXT` | Equivalent |
| Unique constraints | `UNIQUE` | `UNIQUE` | Equivalent |
| Foreign keys | `REFERENCES ... ON DELETE CASCADE` | `REFERENCES ... ON DELETE CASCADE` | Equivalent |

---

## 7. Missing Objects Summary

### Missing from Live Supabase (All Tables)

All 25 tables defined across both schema files are missing from the live Supabase instance:

| Category | Tables |
|----------|--------|
| Core (Phase 1) | `users`, `sellers`, `categories`, `products`, `product_images`, `inventory` |
| Extended (Phase 2) | `brands`, `subcategories`, `addresses`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `deliveries`, `delivery_status_history`, `reviews`, `notifications`, `specification_definitions`, `product_specifications`, `product_approvals`, `seller_payouts`, `coupons`, `rfq_requests`, `rfq_quotations` |

### Present in MySQL but Not in Any Supabase Schema

| Table | Status |
|-------|--------|
| `stock_movements` | NOT TESTED — not defined in `supabase_schema.sql` or `supabase_phase2_schema.sql` |

### Present in Phase 2 Schema but Not in MySQL

| Table | Status |
|-------|--------|
| `brands` | NOT TESTED — not in MySQL |
| `subcategories` | NOT TESTED — not in MySQL |
| `specification_definitions` | NOT TESTED — not in MySQL |
| `product_specifications` | NOT TESTED — not in MySQL |

---

## 8. Side-by-Side Summary

| Audit Area | MySQL Status | Supabase Live Status | Overall |
|------------|-------------|---------------------|---------|
| Environment configuration | N/A | Partially configured (no service role key) | PARTIAL |
| API connectivity | N/A | Reachable, responsive | PASS |
| Table materialization | 24 tables present | 0 tables present | FAIL |
| Core table coverage | Complete | None | FAIL |
| Order/payment/delivery tables | Complete | None | FAIL |
| Customer/cart tables | Complete | None | FAIL |
| Seller payout/analytics tables | Complete | None | FAIL |
| Column-level verification | N/A | Blocked (no service role key) | BLOCKED |
| Data integrity | Operational (primary store) | Empty | FAIL |
| MySQL preservation | Untouched | N/A | PASS |

---

## 9. Recommendations

1. **Materialize tables in Supabase:** Execute `supabase_phase2_schema.sql` in the Supabase SQL Editor to create all 25 tables.
2. **Configure `SUPABASE_SERVICE_ROLE_KEY`:** Add to `.env` for backend schema introspection and privileged operations.
3. **Do not modify MySQL:** The existing MySQL database remains the primary operational store and must not be altered.
4. **Re-run audit after migration:** Once tables are materialized, re-run Phase 1 to verify column-level alignment and data-type consistency.

---

## 10. Compliance Statement

- No files were modified during this audit.
- No `.env` changes were made.
- No database tables were created, altered, or dropped.
- No `INSERT`, `UPDATE`, or `DELETE` queries were executed.
- No secret keys or service tokens are exposed in this report.
- All queries against Supabase were read-only `SELECT` attempts via PostgREST REST API.

---

## Appendix: HTTP Response Details

All table queries returned identical responses:

```
HTTP 404
{"code":"PGRST205","details":null,"hint":null,"message":"Could not find the table 'public.<table_name>' in the schema cache"}
```

`information_schema.tables` query returned:

```
HTTP 404
{"code":"PGRST205","details":null,"hint":null,"message":"Could not find the table 'public.information_schema.tables' in the schema cache"}
```
