# PHASE 8.3.9 – PAYOUTS & ANALYTICS POSTGRESQL MIGRATION REPORT

**Project:** Constructor Marketplace  
**Phase:** 8.3.9 — Payouts & Analytics PostgreSQL Migration (read-only repositories)  
**Date:** 2026-11-18  
**Status:** NOT COMPLETE (critical Supabase runtime data validation blocked by schema/table availability in configured project; see blockers)

---

## 1. Prerequisite Audit Findings

| Item | Status | Evidence / Notes |
|---|---|---|
| `SUPABASE_FINAL_SCHEMA.sql` | PASS | Present (`18709` bytes). Confirms `seller_payouts`, `orders`, `order_items`, `products`, `sellers`, `users`, `payments`, `inventory`, `stock_movements`, etc. No separate `commissions` table. |
| Existing MySQL payout-related tables | PASS (schema/usage confirmed) | `server.js` startup expected columns include `seller_payouts: ['id','seller_id','order_id','net_amount','payout_status']` (schema check). Read usage in `GET /api/seller/payouts` and `GET /api/seller/analytics`. |
| Existing seller payout APIs in `server.js` | PASS (inspected) | `GET /api/seller/payouts` (`server.js:4832`) – seller-scoped, status filter, pagination, reads stored `seller_payouts` (+ `orders.order_number`). `GET /api/seller/analytics` (`server.js:4346`) – seller-scoped, includes stored payout aggregates from `seller_payouts`. |
| Existing commission calculation logic | NOT FOUND / STORED-ONLY | No commission calculation/settlement-creation API or formula code found. Commission fields exist as stored columns on `seller_payouts` (`gross_amount`, `commission_rate`, `commission_amount`, `net_amount`) and are read as-is. No new formula invented. |
| Existing `orderRepository.js` | MISSING | Not present in `server/repositories/`. |
| Existing `orderItemRepository.js` | MISSING | Not present in `server/repositories/`. |
| Existing `paymentRepository.js` | MISSING | Not present in `server/repositories/`. |
| Existing `sellerRepository.js` | PASS | `server/repositories/sellerRepository.js` present (read-only). |
| Existing Supabase connection module | PASS | `server/database/supabase.js` (server-side, service-role env vars, `isReady/getInitializationError`, no credential logging). `server/supabase.js` also present. |
| Existing analytics APIs and queries | PASS (inspected) | `GET /api/seller/analytics` in `server.js` (seller-attributed, read-only MySQL, date filters/presets, stored payouts reported). No admin marketplace analytics API found. |
| Phase 8.1 audit report | INCOMPLETE | `PHASE_8_1_BACKEND_AUDIT_REPORT.md` is empty (0 lines). Audit based on live schema and source inspection. |

**Critical prerequisite gaps:** missing `orderRepository.js`, `orderItemRepository.js`, `paymentRepository.js`; no separate `commissions` table/entity; no confirmed payout/commission calculation API. Supabase runtime validation blocked because configured project schema cache does not expose required domain tables (see Test Results/Blockers).

---

## 2. Confirmed Payout and Commission Schema

### `seller_payouts` (confirmed in `SUPABASE_FINAL_SCHEMA.sql`)
| Column | Type / Constraint | Notes |
|---|---|---|
| `id` | SERIAL PK | Payout record id |
| `seller_id` | INT NOT NULL FK → `sellers(id)` | Seller ownership |
| `order_id` | INT NOT NULL FK → `orders(id)` | Order relationship |
| `gross_amount` | NUMERIC(12,2) NOT NULL | Stored gross |
| `commission_rate` | NUMERIC(5,2) DEFAULT 0.00 | Stored rate |
| `commission_amount` | NUMERIC(12,2) DEFAULT 0.00 | Stored commission |
| `net_amount` | NUMERIC(12,2) NOT NULL | Stored net payout |
| `payout_status` | VARCHAR(20) DEFAULT 'pending' CHECK (`pending`,`processing`,`paid`,`failed`) | Stored status |
| `payout_reference` | VARCHAR(150) | Stored reference |
| `paid_at` | TIMESTAMPTZ | Stored paid timestamp |
| `created_at` | TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP | Stored creation time |

### Commission schema
- **No separate `commissions` table** exists in `SUPABASE_FINAL_SCHEMA.sql` or confirmed MySQL expected columns.
- Commission records are represented by stored fields on `seller_payouts` (`commission_rate`, `commission_amount`, with `gross_amount`/`net_amount`).
- `commissionRepository` methods map **commissionId → `seller_payouts.id`** and read stored values only (documented in repository).

### Related confirmed tables
- `orders(id,user_id,order_number,subtotal,delivery_charge,discount,total_amount,payment_status,order_status,created_at,updated_at)` — no `seller_id`.
- `order_items(id,order_id,product_id,product_name,quantity,unit_price,total_price,created_at)` — no `seller_id`.
- `products(id,seller_id,category_id,...)`.
- `payments(id,order_id,transaction_id UNIQUE,payment_method,amount,currency,payment_status(pending/success/failed/refunded),paid_at,created_at)`.
- `inventory`, `stock_movements` confirmed and present.

---

## 3. Existing Financial Business Rules (preserved; not invented)

- **Seller payout logic (existing):** `GET /api/seller/payouts` returns stored `seller_payouts` rows for authenticated seller (`requireSeller`, seller from session) with optional `status` filter and pagination. No create/update/delete/calculate-save payout API found.
- **Commission rules:** Commission values are **stored** in `seller_payouts` (`commission_rate`, `commission_amount`). No existing formula/calculation routine found to derive or persist commissions; repositories do **not** create or recalculate formulas/percentages.
- **Payment-to-order relationship:** `payments.order_id` FK → `orders.id`; seller payment views in `server.js` scope by orders containing seller-owned products.
- **Seller ownership:** Seller-attributed order metrics derive from `order_items` joined to `products` where `products.seller_id = authenticated seller`. `orders.total_amount` is not treated as a single seller’s revenue.
- **Order status rules:** Existing analytics treats delivered as completed sales in relevant metrics; cancelled excluded from non-cancelled/completed sales where defined; payment `refunded` and order `cancelled` statuses are stored distinctions handled per existing query logic (no new refund logic invented).
- **Common customer-facing product prices / seller-wise settlement:** Product pricing fields exist on `products`; payout settlement values are stored per `seller_payouts` row (seller/order scoped). No changes made.
- **Historical financial records:** Not modified, recalculated, or rewritten.

**Not invented:** commission percentages, payout schedules, tax deductions, processing fees, refund calculations, revenue figures.

---

## 4. Files Created or Modified

### Created
| File | Purpose |
|---|---|
| `server/repositories/payoutRepository.js` | Read-only PostgreSQL repository for stored `seller_payouts` (seller-scoped lookups, status/date filters, history, stored-field summary). |
| `server/repositories/commissionRepository.js` | Read-only commission repository mapped to stored `seller_payouts` commission fields (no separate commissions table, no formula). |
| `server/repositories/analyticsRepository.js` | Read-only analytics repository using bounded reads + application-side aggregation from confirmed tables; seller/admin scope checks and date validation. |
| `PHASE_8_3_9_PAYOUTS_ANALYTICS_REPORT.md` | This report. |

### Modified
- **None.** No changes to `server.js`, existing MySQL routes, `.env`, frontend `src/`, schema SQL files, or production flags.

---

## 5. Repository Methods Implemented

### `server/repositories/payoutRepository.js` (read-only)
| Method | Behavior |
|---|---|
| `getPayoutById(payoutId)` | Validates id; returns normalized payout or `null`; joins order number when available. |
| `getPayoutsBySellerId(sellerId, opts)` | Seller-scoped list with optional `status`, pagination (`page/pageSize`, capped). |
| `getPayoutsByStatus(status, opts)` | Status-filtered list; optional `sellerId` for ownership scoping. |
| `getPayoutsByDateRange(startDate, endDate, opts)` | Date-range (`YYYY-MM-DD`, inclusive by day on `created_at`) with validation; optional `sellerId`/`status`. |
| `getPayoutHistory(sellerId, opts)` | Seller-scoped history (newest first) with optional status/date filters and pagination. |
| `getPayoutSummary(sellerId)` | Aggregates **stored** `gross_amount/commission_amount/net_amount/payout_status` for seller (no recalculation of business formulas). |

### `server/repositories/commissionRepository.js` (read-only, `seller_payouts`-backed)
| Method | Behavior |
|---|---|
| `getCommissionById(commissionId)` | Maps to `seller_payouts.id`; returns stored commission fields or `null`. |
| `getCommissionsByOrderId(orderId, opts)` | Order-scoped; optional `sellerId` ownership filter. |
| `getCommissionsBySellerId(sellerId, opts)` | Seller-scoped; optional `orderId`. |
| `getCommissionHistory(sellerId, opts)` | Seller-scoped history with optional date range/pagination. |
| `getCommissionSummary(sellerId)` | Sums stored commission/gross/net fields from `seller_payouts`; `formulaInvented: false`. |

### `server/repositories/analyticsRepository.js` (read-only)
| Method | Behavior / scope |
|---|---|
| `getMarketplaceOverview(filters)` | **Admin-scoped only** (`isAdmin === true` required). Marketplace aggregates from orders/order_items/products/sellers/payouts with date filters; distinguishes gross/non-cancelled/completed(delivered) sales and stored payout totals. |
| `getSalesSummary(filters)` | Seller-scoped by `sellerId` (or admin+sellerId); marketplace summary only if `marketplace===true` with admin scope. Seller attribution via order_items→products.seller_id; excludes cancelled from non-cancelled sales; status breakdown/AOV from seller-owned lines. |
| `getSellerPerformance(sellerId, filters)` | Seller-scoped performance combining sales summary, stored payout aggregates, inventory/product count, stock movement totals in range. |
| `getProductPerformance(filters)` | Seller-scoped (or admin+sellerId) product-level units/orders/sales from seller-attributed order items; paginated output. |
| `getOrderStatistics(filters)` | Seller-scoped order counts/sales by status based on seller-attributed order items. |
| `getRevenueSummary(filters)` | Seller-scoped or admin marketplace; reports gross/completed sales and **stored** payout commission/net with explicit distinctions; no net-revenue formula invented. |

**Common safeguards:** `isReady()` checks, positive-integer ID validation, `YYYY-MM-DD` date validation, date-range ordering checks, pagination caps, seller/admin scope guards, bounded fetch loops, application-side aggregation (limitation documented).

---

## 6. Analytics Supported

- **Supported (implemented, subject to Supabase table availability):** seller sales summary (gross/non-cancelled/completed-delivered, units, AOV, status breakdown), seller performance, seller product performance, seller order statistics, seller revenue summary with stored payout/commission distinction, admin-only marketplace overview/sales-revenue aggregates.
- **Partially/limited:** application-side aggregation over fetched rows (not DB-side aggregate views/RPCs); performance/scale not optimized for large datasets.
- **Not supported / not claimed:** payout execution/creation, commission calculation or persistence, refund calculation, tax/fee deduction logic, net-revenue formulas beyond stored fields, analytics requiring missing `orderRepository/orderItemRepository/paymentRepository` abstractions (direct table reads used instead with limitations), any metric requiring unavailable/missing schema.

---

## 7. Security Checks

| Check | Result | Notes |
|---|---|---|
| Seller ownership enforcement | PASS (design) | Seller-scoped methods filter by `seller_id` / derive from seller-attributed order items (`products.seller_id`). `getPayoutById`/status/date methods accept optional `sellerId` scoping; callers must enforce authorization. |
| Marketplace-wide analytics restriction | PASS | `getMarketplaceOverview` and marketplace `getRevenueSummary/getSalesSummary` require `isAdmin === true`. |
| Service-role key exposure | PASS | No service-role key in frontend; repositories use server-side `server/database/supabase.js`. No credentials logged. |
| Payment credentials/secrets exposure | PASS | No payment gateway credentials handled; reads only stored DB fields. |
| Filter/identifier validation | PASS | IDs, dates, status, pagination validated; invalid inputs throw 400-style errors. |
| RLS reliance | NOT RUN / N/A | Repositories use server service-role client; RLS policies not exercised here. Application-level scoping implemented; existing RLS policies unchanged. |
| Parameterization / injection | PASS (design) | Supabase query builder with bound filters; no raw SQL string concatenation of untrusted input. |

---

## 8. Test Results

| # | Test | Result | Details |
|---|---|---|---|
| 1 | JavaScript syntax validation | **PASS** | `node --check server/repositories/payoutRepository.js`, `commissionRepository.js`, `analyticsRepository.js`, and `server.js` all exit 0. |
| 2 | Repository import validation | **PASS** | ESM imports of all 3 new repositories succeeded (`imports ok`). Note: `@supabase/supabase-js` emitted Node 20 deprecation warning (environmental). |
| 3 | Supabase connection test | **PASS** | `node server/database/test-supabase-connection.js` → `[PASS] Successfully accessed table 'users'...` |
| 4 | Seller payout lookup validation | **FAIL (runtime/env)** | Live Supabase queries failed: `Could not find the table 'public.seller_payouts' in the schema cache`. Validation behavior verified: invalid id → 400 (PASS), invalid status → 400 (PASS). Missing-record/structure checks against live table: FAIL due to table unavailability. |
| 5 | Seller ownership validation | **PASS (design) / NOT RUN (live cross-seller)** | Seller filters implemented; live cross-seller isolation against real Supabase rows not verifiable while `seller_payouts`/domain tables unavailable in schema cache. |
| 6 | Commission lookup validation | **FAIL (runtime/env)** | Same `seller_payouts` table-not-found-in-schema-cache error for live lookups. Commission-to-payout mapping and stored-only summary logic validated in code; `formulaInvented === false` asserted by design. |
| 7 | Commission relationship validation | **PASS (schema/source)** | Confirmed no separate `commissions` table; commission fields and relationships sourced from `seller_payouts(seller_id,order_id,gross/commission_rate/commission_amount/net)` with FKs to sellers/orders. |
| 8 | Analytics calculation validation | **FAIL (runtime/env)** | Live seller-scoped analytics queries failed: `Could not find the table 'public.products' in the schema cache` (and dependent joins/tables unavailable). Scope/date guards verified (admin required for marketplace, seller scope required, invalid date range rejected). |
| 9 | Date range validation | **PASS** | Reversed/invalid date inputs rejected with 400 in payout/commission/analytics methods. |
| 10 | Financial field accuracy checks | **NOT RUN** | Cannot compare repository outputs to stored Supabase financial records because required tables are not exposed in schema cache in configured project. |
| 11 | Unauthorized access validation | **PASS** | `getMarketplaceOverview` (and marketplace revenue/sales paths) reject non-admin scope with 403. Seller-scoped analytics reject missing seller scope with 400. |
| 12 | Read-only operation audit | **PASS** | New repositories contain no `.insert/.update/.delete/.upsert/.rpc` calls and no SQL write statements; only `select/eq/in/gte/lte/range/order` read operations used. |
| 13 | Existing frontend build | **PASS** | `npm run build` completed successfully (Vite v8.3.1, 1951 modules transformed). Pre-existing chunk-size warning only. |

**Summary:** 8 PASS, 4 FAIL (runtime/env blocked by Supabase schema cache/table availability), 1 NOT RUN.

---

## 9. Missing Dependencies

| Dependency | Status | Impact |
|---|---|---|
| `server/repositories/orderRepository.js` | Missing | Analytics/payout-adjacent order reads performed via direct table queries with limitations. |
| `server/repositories/orderItemRepository.js` | Missing | Seller attribution and sales aggregation use direct `order_items` reads. |
| `server/repositories/paymentRepository.js` | Missing (if intended) | Payment/refund-aware analytics limited to stored status fields and direct reads where needed. |
| Separate `commissions` table | Missing (not in schema) | Commission repository backed by `seller_payouts`; `commissionId` mapped to payout id. |
| Supabase domain tables in schema cache | Missing/unavailable in configured project | Blocks live repository queries for payouts/analytics (`seller_payouts`, `products`, etc. not found in schema cache). |
| Payout/commission calculation API & formulas | Not found | Cannot validate or reproduce calculation logic; stored values only. |
| `PHASE_8_1_BACKEND_AUDIT_REPORT.md` content | Empty | Reduced historical audit traceability. |

---

## 10. MySQL Impact

- **None.** No MySQL queries, routes, pool configuration, or business logic modified.
- Existing MySQL-backed APIs (`/api/seller/payouts`, `/api/seller/analytics`, `/api/seller/payments*`, etc.) remain unchanged.

---

## 11. Production API Impact

- **None.** No production routes switched to Supabase/PostgreSQL repositories.
- No changes to `server.js` route handlers, authentication, authorization, or response contracts.
- `USE_SUPABASE_DATABASE` remains **unset** (not enabled).

---

## 12. Remaining Blockers

1. **Supabase schema/table availability (critical):** `public.seller_payouts`, `public.products`, and other required domain tables not found in Supabase schema cache for the configured project; live repository read validation cannot pass until schema is materialized/exposed and cache refreshed (no schema changes performed in this phase).
2. **Missing prerequisite repositories:** `orderRepository.js`, `orderItemRepository.js`, `paymentRepository.js` not implemented.
3. **No separate commission entity/table:** commission handling limited to stored `seller_payouts` fields; mapping is explicit but not a normalized commission model.
4. **No confirmed payout/commission calculation API/formula:** only stored financial values can be reported safely.
5. **Analytics scalability:** application-side aggregation over fetched rows is a migration-validation approach, not a production-scale replacement for optimized SQL/RPC/views.
6. **Live financial accuracy verification:** NOT RUN due to blocker (1).

---

## 13. Final Recommendation

- **Do not claim Phase 8.3.9 complete** and **do not switch production APIs** to these repositories yet.
- Resolve blocker (1): ensure `SUPABASE_FINAL_SCHEMA.sql` domain tables (at minimum `seller_payouts`, `orders`, `order_items`, `products`, `payments`, `inventory`, `stock_movements`, `sellers`) are materialized in the target Supabase project and visible to the PostgREST schema cache, then re-run live lookup/accuracy tests.
- Implement or explicitly defer missing `orderRepository.js`, `orderItemRepository.js`, and `paymentRepository.js` per migration plan; consider DB-side aggregation (approved views/RPCs) for production analytics.
- Keep all operations read-only, preserve stored financial values (no recalculation/invention), maintain seller/admin scoping, and retain MySQL as the active production data path until full validation passes.
- If commission modeling or payout calculation is required later, define schema/formulas explicitly and obtain approval before any schema or write-path changes.
