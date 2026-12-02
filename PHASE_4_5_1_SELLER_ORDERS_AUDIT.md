# PHASE 4.5.1 – SELLER ORDERS LISTING & MANAGEMENT
## STEP 1 – Existing System Audit

**Audit type:** read-only inspection (DB schema, `server.js`, `src/pages/SellerPanelPage.jsx`, `src/page-styles.css`, `src/App.jsx`).
**No code was modified during this audit. No data was inserted, updated or deleted.**

---

## 1. Database schema (source of truth)

All definitions below were captured with `SHOW CREATE TABLE` against the live database
`construction_marketplace` (MySQL `8.0.46`, `utf8mb4_0900_ai_ci`).

### 1.1 `orders`
```sql
CREATE TABLE `orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `order_number` varchar(50) NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  `delivery_charge` decimal(10,2) DEFAULT '0.00',
  `discount` decimal(10,2) DEFAULT '0.00',
  `total_amount` decimal(12,2) NOT NULL,
  `payment_status` enum('pending','paid','failed','refunded') DEFAULT 'pending',
  `order_status` enum('pending','confirmed','processing','shipped','delivered','cancelled') DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_number` (`order_number`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;
```

### 1.2 `order_items`
```sql
CREATE TABLE `order_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `product_id` int NOT NULL,
  `product_name` varchar(200) NOT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `total_price` decimal(12,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`)
) ENGINE=InnoDB;
```

### 1.3 `payments`
```sql
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `transaction_id` varchar(150) DEFAULT NULL,
  `payment_method` enum('razorpay','upi','card','netbanking','cod') NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(10) DEFAULT 'INR',
  `payment_status` enum('pending','success','failed','refunded') DEFAULT 'pending',
  `paid_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `transaction_id` (`transaction_id`),
  KEY `order_id` (`order_id`),
  CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB;
```

### 1.4 `deliveries`
```sql
CREATE TABLE `deliveries` (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` int NOT NULL,
  `delivery_partner` varchar(150) DEFAULT NULL,
  `delivery_person_name` varchar(150) DEFAULT NULL,
  `delivery_phone` varchar(15) DEFAULT NULL,
  `tracking_id` varchar(150) DEFAULT NULL,
  `delivery_status` enum('pending','processing','ready_for_dispatch','assigned','picked_up','in_transit','out_for_delivery','delivered','failed') DEFAULT 'pending',
  `estimated_delivery` datetime DEFAULT NULL,
  `dispatched_at` datetime DEFAULT NULL,
  `delivered_at` datetime DEFAULT NULL,
  `delivery_notes` text,
  `failure_reason` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `order_id` (`order_id`),
  CONSTRAINT `deliveries_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE=InnoDB;
```

### 1.5 `delivery_status_history`
```sql
CREATE TABLE `delivery_status_history` (
  `id` int NOT NULL AUTO_INCREMENT,
  `delivery_id` int NOT NULL,
  `from_status` enum('pending','assigned','picked_up','in_transit','out_for_delivery','delivered','failed') DEFAULT NULL,
  `to_status` enum('pending','assigned','picked_up','in_transit','out_for_delivery','delivered','failed') NOT NULL,
  `changed_by` int NOT NULL,
  `note` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `delivery_id_created_at` (`delivery_id`,`created_at`),
  KEY `delivery_status_history_ibfk_2` (`changed_by`),
  CONSTRAINT `delivery_status_history_ibfk_1` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries` (`id`) ON DELETE CASCADE,
  CONSTRAINT `delivery_status_history_ibfk_2` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB;
```

### 1.6 Seller / product / user chain (used for seller scoping)
```sql
products  (id, seller_id -> sellers.id, category_id -> categories.id, product_name, sku, unit, status, ...)
sellers   (id, user_id -> users.id, business_name, status enum('pending','approved','rejected'))
users     (id, name, email, password, role enum('customer','seller','admin'))
```

---

## 2. Critical structural findings

### F1 — `orders` has **no** `seller_id`
Confirmed. Seller scope is **only** derivable through
`order_items.product_id -> products.seller_id`.
Every seller order query must join `order_items` + `products`, never filter `orders.seller_id`.

### F2 — `order_items` has **no** `seller_id` and no seller-level price fields
`unit_price` and `total_price` are order lines, so "seller order total" must be
`SUM(oi.total_price)` over the seller's own lines only (not `orders.total_amount`, which is the whole order across all sellers).

### F3 — Row counts (live)
| Table | Rows |
|---|---|
| `orders` | **0** |
| `order_items` | **0** |
| `payments` | **0** |
| `deliveries` | **0** |
| `delivery_status_history` | **0** |
| `products` | 1 |
| `sellers` | 2 |
| `users` | 4 |

The orders module therefore has **no data to render**. The empty state is the real, correct output.

### F4 — Nothing in the codebase creates orders
`server.js` contains **zero** `INSERT INTO orders`, `INSERT INTO order_items`, `INSERT INTO payments`.
The only order-related insert is `INSERT INTO deliveries` (`server.js:3221`).
There is no customer-facing cart/checkout order-submit endpoint.
**Consequence:** `orders` can only be populated by an external/manual process, so the seller
orders listing will always render its empty state until an order-creation flow exists (a later phase).

### F5 — Payment vocabulary mismatch between `orders` and `payments`
- `orders.payment_status` = `pending | paid | failed | refunded`
- `payments.payment_status` = `pending | success | failed | refunded`

`'paid'` vs `'success'` are not interchangeable. Any code mapping one enum to the other must translate explicitly.

### F6 — `delivery_status_history` enum is narrower than `deliveries.delivery_status`
`deliveries.delivery_status` allows `processing` and `ready_for_dispatch`, but
`delivery_status_history.to_status` / `from_status` do **not**.
Inserting a history row for those two states would fail in strict mode.
Pre-existing schema defect; outside 4.5.1 scope, recorded for a later phase.

---

## 3. Existing seller order APIs

All are guarded by `requireSeller` (signed cookie, `users.role = 'seller'`, `sellers.status = 'approved'`).

| # | Route | file:line | Returns | Payment data? |
|---|---|---|---|---|
| 1 | `GET /api/seller/orders` | `server.js:2179` | Flat one-row-per-order-item list (used by the Dashboard "Recent orders" table) | **No** |
| 2 | `GET /api/seller/orders/list` | `server.js:2232` | Paginated **grouped orders** + `pagination`; filters `search`, `status`, `fromDate`, `toDate`; sorts `date/amount/status` | **No** |
| 3 | `GET /api/seller/orders/items` | `server.js:2332` | Paginated **order-item rows** (the Orders page); filters `search`, `status`, `categoryId`, `fromDate`, `toDate`; 8 sort modes | **No** |
| 4 | `GET /api/seller/orders/reports` | `server.js:2549` | Sales/report aggregates | **No** |
| 5 | `GET /api/seller/orders/summary` | `server.js:2653` | Status counters for Dashboard | **No** |
| 6 | `GET /api/seller/orders/:orderId` | `server.js:2680` | Order header + seller items + delivery + timeline | **No** |
| 7 | `PATCH /api/seller/orders/:orderId/status` | `server.js:2766` | Status transition (out of 4.5.1 scope) | n/a |

### 3.1 Seller scoping — verified correct
Routes 1, 2, 3 use `WHERE p.seller_id = ?`.
Route 6 uses `EXISTS (SELECT 1 FROM order_items ... WHERE sellerProduct.seller_id = ?)`.
No route leaks another seller's items.

### 3.2 Search coverage (current)
`server.js:2370`
```sql
(CAST(o.id AS CHAR) = ? OR o.order_number LIKE ? OR oi.product_name LIKE ?)
```
Matches: order id (exact), order number (partial), product name (partial).
**Does not match customer name** — gap for STEP 3.

Input guard: `/^[\w\s\-().,/&]+$/`, max 100 chars → rejects quotes/semicolons; all values bound as parameters.

### 3.3 Known backend defects found
- **D1** `orders.payment_status` exists but is **not selected** by routes 1, 2, 3, 6 → the UI cannot show real payment state.
- **D2** Route 3 search omits `u.name`, so "search by customer" is impossible.
- **D3** `payments` rows are never read by any seller route, so per-transaction detail is unavailable.

---

## 4. Frontend audit

Single implementation: `src/pages/SellerPanelPage.jsx`.

### 4.1 Orders page — `ordersPage()` at `src/pages/SellerPanelPage.jsx:2519`
Present and substantially complete:

| Element | Line | Status |
|---|---|---|
| Search box (order id / order number / product) | 2549-2556 | Present |
| Status filter | 2557-2563 | Present |
| From / To date filter | 2564-2571 | Present |
| Sort select (8 modes) | 2572-2584 | Present |
| Loading state | 2594-2595 | Present |
| Error state + Retry | 2587-2592 | Present |
| Empty state | 2596-2599 | Present |
| Pagination | 2654+ | Present |
| Table: Order, Date, Product, SKU, Qty, Amount, Customer, Order Status, Payment Status, Delivery Status, Details | 2604-2616 | Present |
| Row → detail drawer | 2636-2646 + 749-775 | Present |

### 4.2 "Order Management" — duplication question
**Answer: it is not a duplicate implementation; it is a dead placeholder.**

- Nav entry: `src/pages/SellerPanelPage.jsx:14` — `['Order Management', ShoppingCart]` (same icon as `Orders`).
- Route map: `src/pages/SellerPanelPage.jsx:26` — `'/seller/order-management': 'Order Management'`.
- State block comment `// Order Management State` at line 365 is the only other reference.
- `pageView` (lines 3506-3516) has **no `Order Management` case**, so it falls through to `otherPage()` (3493-3504), which renders the generic "not connected to the existing database" card.

So the module has **two nav entries for one feature**, one of which renders a false statement
("No database-backed data is available") even though `orders`, `order_items`, `deliveries`
and `payments` are all connected and queried.

### 4.3 Other frontend defects
- **D4** Payment Status is hardcoded: `src/pages/SellerPanelPage.jsx:2634`
  `<span className="sp-badge" title="Payment status is not available in the existing order schema.">Not tracked</span>`
  → the title is factually wrong; `orders.payment_status` exists.
- **D5** Same hardcode in the Dashboard order modal: `src/pages/SellerPanelPage.jsx:1696` `<b>Not tracked</b>`.
- **D6** Order detail drawer never shows payment status (`ordersPage` detail block 2664-2772).
- **D7** Global header search placeholder is wrong on this page: `src/pages/SellerPanelPage.jsx:3538`
  falls back to `'Search products...'` for `Orders`.
- **D8** `displayStatus` (`src/pages/SellerPanelPage.jsx:81-104`) has no mapping for `paid`, `refunded`, `success` → would render raw lowercase text.
- **D9** `src/page-styles.css` has no `.sp-badge-paid` / `.sp-badge-refunded` / `.sp-badge-failed` rules → payment badges would render unstyled.

### 4.4 `orders` state flow
`loadSellerData()` (`452-516`) calls `/api/seller/orders` (flat rows) into `orders` state, used for Dashboard widgets.
The Orders page itself uses a separate paginated fetch of `/api/seller/orders/items` (`715-747`).
Both are seller-scoped; no duplication of source of truth, but `loadSellerData` validates
`order.amount` as finite — adding fields must not break that guard (`477-480`).

---

## 5. Repair plan (STEP 2 + STEP 3)

**Backend (`server.js`)** — additive, no schema changes:
1. `GET /api/seller/orders` (2181): add `o.payment_status AS paymentStatus`.
2. `GET /api/seller/orders/list` (2302): add `o.payment_status AS paymentStatus` + GROUP BY entry.
3. `GET /api/seller/orders/items` (2417): add `o.payment_status AS paymentStatus`.
4. `GET /api/seller/orders/:orderId` (2689): add `o.payment_status AS paymentStatus` and return `payments` rows for the order.
5. Search: add `u.name LIKE ?` to `/api/seller/orders/items` (and `/list`) so customer search works.

**Frontend (`SellerPanelPage.jsx`, `page-styles.css`)**:
6. `displayStatus`: add `paid`, `refunded`, `success`.
7. Orders table: real `<Badge value={item.paymentStatus} />` instead of "Not tracked".
8. Order detail drawer: payment status + payment transaction list.
9. Dashboard modal: real payment status.
10. Remove the dead `Order Management` nav entry + route mapping (single source of truth).
11. Header search placeholder: `Orders` → "Search orders…".
12. CSS: `.sp-badge-paid`, `.sp-badge-refunded`, `.sp-badge-failed`.

**Out of scope (later subphases):** order creation/checkout API, status transitions, delivery
management, reports, `delivery_status_history` enum fix, `orders`/`payments` enum alignment.

**Verification constraint:** `orders`, `order_items`, `payments` are all empty and no code creates
orders, so end-to-end row rendering cannot be proven with production data. Verification will use
(i) live API probes for auth/scope/empty/loading/error, and (ii) a rolled-back transaction that
seeds temporary rows to prove the SQL returns correctly seller-scoped rows and correct totals,
then `ROLLBACK` so no test data is persisted.