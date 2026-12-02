# PHASE 4.7.2 – Seller Customer Insights & Analytics (Audit)

**Scope:** read-only audit of existing customer management (4.7.1), analytics (4.6.6), seller order APIs, auth, and live MySQL schema. No schema/data writes.

## 1. Existing implementation
- **APIs (all `requireSeller`, seller from session `request.seller.sellerId`):**
  - `GET /api/seller/customers` (`server.js:3286`): paginated seller-associated customers (exists via seller-owned `order_items→products`), search/status/date/sort, parameterized.
  - `GET /api/seller/customers/summary` (`server.js:3411`): total unique, repeat (>=2 orders), new customers during period (requires from/to), seller-specific purchases, avg order value, recent purchasers. Date filters `fromDate/toDate` (YYYY-MM-DD) only; no presets. Includes all order statuses (no cancelled/refunded exclusion documented).
  - `GET /api/seller/customers/:customerId` (`server.js:3526`) and `/orders` (`:3588`): seller-scoped detail/history.
  - Order/analytics: `/api/seller/orders*`, `/api/seller/analytics` (4.6.6, supports presets incl. `last_90_days` via `parseReportDateRange`).
- **Frontend:** `customersPage()` in `src/pages/SellerPanelPage.jsx:3071` lists customers with filters + detail/history (4.7.1). No insights/trends/segments/preferences UI. Existing analytics page separate.
- **Auth:** `requireSeller` verifies signed cookie, `users.role='seller'`, `sellers.status='approved'`; seller id server-derived.

## 2. Live schema (relevant)
- `users(id,name,email,role)` rows=4; `orders(id,user_id,order_number,subtotal,delivery_charge,discount,total_amount,payment_status pending/paid/failed/refunded,order_status pending/confirmed/processing/shipped/delivered/cancelled,created_at,updated_at)` rows=0, no `seller_id`; `order_items(id,order_id,product_id,product_name,quantity,unit_price,total_price)` rows=0, no `seller_id`; `products(id,seller_id,category_id,...)` rows=4; `categories(id,name,slug,status)` rows=12; `addresses(id,user_id,...)` rows=0. Seller association only via `order_items.product_id→products.seller_id`.

## 3. Gaps for 4.7.2
- No insights endpoint covering: new vs repeat classification for selected period (with clear first-purchase definition), active/no-recent-inactivity segments, purchase frequency/segments, product/category preferences (unique customers per product/category), daily/weekly/monthly trends incl. new/repeat/unique customers, repeat purchase rate, avg orders per customer, avg time between purchases. Existing summary lacks presets, cancelled/refunded treatment, and most required breakdowns.
- No Customer Insights UI sections (overview, trends, segments, preferences) or preset period filters in Customers module.

## 4. Calculation/guardrails to apply
- Qualifying seller-involved order: distinct `orders.id` having >=1 `order_items` for `products.seller_id = authenticated seller`. Count each order once (COUNT DISTINCT). Purchase amounts = sum seller-owned `order_items.total_price` (never `orders.total_amount`).
- **Completed/qualifying purchases:** exclude `orders.order_status='cancelled'` from purchase counts/amounts and customer classification based on purchases; document. `orders.payment_status='refunded'` treated as not a completed purchase for value metrics where applicable and documented (order_status/refund can coexist in schema); exclude refunded orders from completed purchase value consistently and state definition.
- New customer (period): first qualifying (non-cancelled, non-refunded-for-completion) seller purchase occurred within period. Repeat customer (seller lifetime within context): >=2 distinct qualifying seller orders (overall) — reported alongside period activity; segment logic documented. Active: qualifying purchase within selected activity window (default = selected period end/window). No-recent-purchase: had qualifying purchase historically but none within inactivity window (e.g. last 30 days relative to period end) — documented, never inferred from short filter alone without historical basis.
- No PII beyond authorized identifiers (id/name/email already exposed in 4.7.1 list for seller-associated customers); do not expose addresses. Parameterized SQL, `requireSeller`, session seller id only.

## 5. Plan
- Add `GET /api/seller/customers/insights` (read-only, `requireSeller`) reusing `parseReportDateRange` for presets/today/7/30/90/this/prev month/custom; return overview, segments/frequency, trends, product/category preferences, KPI definitions. Keep existing 4.7.1 endpoints/UI behavior intact.
- Add insights UI inside `customersPage()` (sections A–E, filters, charts/tables, link to existing detail). Honest empty states when no qualifying records. No DB writes/migrations/.env/demo data.