# PHASE 4.6.6 – SELLER PERFORMANCE ANALYTICS
## Existing Implementation Audit (read-only, pre-change)

**Audited:** `server.js`, `src/pages/SellerPanelPage.jsx`, `src/page-styles.css`, `src/App.jsx`, live MySQL schema/rows for `construction_marketplace` (MySQL 8.0.46). No schema/data changes made.

## 1. Live schema & row counts (relevant tables)
| Table | Rows | Key columns (actual) |
|---|---:|---|
| `orders` | 0 | `id,user_id,order_number,subtotal,delivery_charge,discount,total_amount,payment_status(pending/paid/failed/refunded),order_status(pending/confirmed/processing/shipped/delivered/cancelled),created_at,updated_at` — **no `seller_id`** |
| `order_items` | 0 | `id,order_id,product_id,product_name,quantity,unit_price,total_price,created_at` — **no `seller_id`** |
| `products` | 1 | `id,seller_id,category_id,product_name,sku,price,discount_price,stock_quantity,unit,min_order_quantity,status(pending/approved/rejected/inactive)` |
| `categories` | 12 | `id,name,slug,status(active/inactive)` |
| `sellers` | 2 | `id,user_id,business_name,status` |
| `users` | 4 | `id,name,email,role` |
| `inventory` | 1 | `id,product_id UNIQUE,available_quantity,reserved_quantity,low_stock_alert,updated_at` |
| `stock_movements` | 2 | `id,product_id,seller_id,movement_type(in/out/adjustment),previous_quantity,new_quantity,quantity_change,reason,reference,created_at` |
| `payments` | 0 | `id,order_id,transaction_id,payment_method,amount,currency,payment_status(pending/success/failed/refunded),paid_at` — enum differs from `orders.payment_status` |
| `deliveries` | 0 | `id,order_id UNIQUE,delivery_status(pending,processing,ready_for_dispatch,assigned,picked_up,in_transit,out_for_delivery,delivered,failed),...` |
| `seller_payouts` | 0 | `id,seller_id,order_id,gross_amount,commission_rate,commission_amount,net_amount,payout_status(pending/processing/paid/failed),payout_reference,paid_at` |

**Ownership:** seller attribution only via `order_items.product_id → products.seller_id` (and `stock_movements.seller_id`, `inventory` via product). `orders`/`payments` are order-level; multi-seller orders possible in schema.

## 2. Existing analytics/reporting APIs (all `requireSeller`, seller from session)
| Route | Location | Behavior / gaps |
|---|---|---|
| `GET /api/seller/analytics` | `server.js:3441` | Fixed (no date filters). Returns `summary{orderCount,grossSales,totalRevenue,deliveredSales,openSales,openOrders,pendingOrders(=openStatuses, mislabeled),deliveredOrders,cancelledOrders}`, `daily/weekly/monthly/yearly` trends (sales+orders), 30d `comparison` (includes cancelled in revenue), `payouts`. **Missing:** units sold, AOV, growth %, confirmed/processing/shipped counts, completion/cancellation rates, product/category/customer/inventory performance, stock movements, filter support. Dashboard depends on this shape. |
| `GET /api/seller/orders/reports` | `server.js:2551` | Date presets `today,last_7_days,last_30_days,this_month,previous_month,all,custom` (**no `last_90_days`**), status/category/search filters. Returns summary, statusBreakdown, monthlySales, productSales(top 50), categorySales. **Gaps:** no units-sold total, no AOV, no growth, no confirmed in summary, statusBreakdown.sales not explicitly excluding cancelled, category "orders" can double-count same order across categories (COUNT DISTINCT per group is fine per category row but contribution needs care), no inventory/customer/stock-movement metrics. |
| `GET /api/seller/orders/summary` | `server.js:2655` | All-time status counts + gross/delivered sales (correct scoping). |
| `GET /api/seller/inventory` | `server.js:2018` | Seller products joined to `inventory` (available/reserved/lowStockAlert). No aggregate/period movement metrics. |
| `GET /api/seller/inventory/:productId/history` | `server.js:2131` | Per-product stock movements (paginated). No seller-wide trend. |
| `GET /api/seller/payouts` | `server.js:3699` | Payout list/summary data exists but rows=0; commission is stored, not to be invented. |

## 3. Frontend (SellerPanelPage.jsx)
- **Dashboard** (`dashboard()` ~:1451): uses `/api/seller/analytics` + `/api/seller/orders/summary` + flat `/api/seller/orders`; shows trend chart (`SellerTrendChart`, SVG), KPIs, 30d comparison. Expects `analytics.summary/daily/weekly/monthly/yearly/comparison/payouts`.
- **Analytics / Sales & Earnings** (`analyticsPage()` ~:2993, route for both): fetches `/api/seller/orders/reports` and `/api/seller/orders/items` (history). UI: filters (missing Last 90 Days), summary stats, monthly bar-list, status/product/category tables, order history. **Not a dedicated analytics dashboard** with required charts (sales trend chart, order status chart, product/category/inventory charts) or all required KPIs/sections (inventory/customer/growth/AOV/rates/units sold). No duplicate Analytics page component, but page is report/history-centric.
- **Charting:** no chart library in `package.json`; existing `SellerTrendChart` (SVG) and CSS progress bars (`sp-dashboard-progress`) can be reused/extended without adding deps.
- **Inventory page** shows stock states but not analytics trends/movement aggregates.

## 4. Duplicate / risky calculations
- Revenue computed in dashboard (`groupedOrders`/client), analytics endpoint, orders summary, and orders reports — risk of divergence; must standardize: **Gross Sales** = sum of seller-owned `order_items.total_price` (all statuses) in period; **Completed Sales** = same for `orders.order_status='delivered'`; exclude cancelled from "completed"/non-cancelled sales where defined. Never use `orders.total_amount` as seller revenue.
- `analytics.summary.pendingOrders` currently counts open statuses (pending/confirmed/processing/shipped) — misleading naming; keep compat but provide correct per-status counts.
- `analytics.comparison` currently does not exclude cancelled — must be defined clearly.
- Category `orders` (COUNT DISTINCT per category) means one order can appear in multiple categories; category contribution % must be based on sales amounts with defined denominator (seller gross sales, non-cancelled) and documented.

## 5. Metrics feasibility (actual schema)
- **Calculable:** sales totals (gross/completed/delivered), units sold, distinct order counts by status, AOV (seller sales / distinct seller orders, defined), rates, daily/weekly/monthly trends, best/lowest products (by units/sales/orders), category sales/units/orders/contribution, inventory totals/available/reserved/low/out counts, stock in/out/adjustment totals & movement trends from `stock_movements`, unique/repeat customers and orders-per-customer from seller-attributed orders.
- **Not calculable / must not invent:** profit/net earnings/commission/settlement values (cost data absent; `seller_payouts` empty—report actual aggregates only), customer acquisition/retention beyond repeat-purchase counts, previous-period figures where no baseline (show N/A/0 with defined handling), any metric requiring missing tables/columns.

## 6. Security / safety
- `requireSeller` guards all seller analytics/report endpoints; seller id from `request.seller.sellerId` (session). No `CREATE/ALTER/DROP/TRUNCATE/INSERT/UPDATE/DELETE`, no migrations, no `.env` changes, no demo data. Parameterized SQL in existing routes; new/changed queries must remain parameterized and seller-scoped.

## 7. Planned changes (to be implemented)
- Extend `GET /api/seller/analytics` with validated date filters (`preset`: today,last_7_days,last_30_days,last_90_days,this_month,previous_month,all,custom + `fromDate/toDate`), keep backward-compat fields, add structured sections: `filters`, `sales` (gross/completed, units, AOV, growth, daily/weekly/monthly), `orders` (status counts, completion/cancellation rates), `products` (best/lowest, stock states), `categories` (sales/units/orders/contribution), `inventory` (listed/available/reserved/low/out, stock in/out, movement trend), `customers` (unique/repeat/orders-per-customer/trend), `kpis`, `kpiDefinitions`.
- Add `last_90_days` to `parseReportDateRange` and frontend presets.
- Rework `analyticsPage` to consume `/api/seller/analytics` (single source) with date filters, required summary cards, charts (SVG/CSS, no new deps), tables, loading/empty/error states; keep responsive styling. Reuse existing endpoint/component (no duplicates).
- Document KPI definitions and verification results in final report.