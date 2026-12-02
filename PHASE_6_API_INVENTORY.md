# PHASE_6_API_INVENTORY.md

**Project:** Constructor Marketplace  
**Phase:** 6 — Customers, Support, Notifications & Coupons Management  
**Date:** 2026-11-19  
**Auth:** All Phase 6 APIs require `requireAdmin` middleware (HMAC-SHA256 session cookie `constructor_seller_session`)  
**Database:** MySQL `construction_marketplace` only

---

## BASE URL

`http://127.0.0.1:3001/api`

All requests include `credentials: 'include'` (session cookie). No `VITE_*` or service-role keys are used.

---

## MODULE 1 — CUSTOMER MANAGEMENT

| # | Method | Path | Auth | Description | Query Params / Body |
|---|--------|------|------|-------------|---------------------|
| 1.1 | GET | `/api/admin/customers` | requireAdmin | List customers with pagination, search, registration-date filter | `page`, `pageSize`, `q` (name/email), `from` (YYYY-MM-DD), `to` (YYYY-MM-DD) |
| 1.2 | GET | `/api/admin/customers/:id` | requireAdmin | Customer profile: user, addresses, order history, summary | Path param `:id` (customer user id) |

**Response (1.1):** `{ customers: [{id,name,email,role,createdAt,status,blocked}], total, page, pageSize, pageCount }`  
**Response (1.2):** `{ customer:{...}, addresses:[{...}], orders:[{id,orderNumber,totalAmount,paymentStatus,orderStatus,createdAt}], summary:{totalOrders,deliveredOrders,cancelledOrders,totalSpent} }`

**DB tables:** `users` (role='customer'), `addresses`, `orders`, `order_items`  
**Limitation:** `users` has no status/blocked column — `status`/`blocked` are hardcoded (see PHASE_6_PENDING_ISSUES.md)

---

## MODULE 2 — CUSTOMER SUPPORT

No APIs implemented. No `support_tickets` table exists in MySQL.

Proposed endpoints (not implemented, pending schema):

| # | Method | Path | Description |
|---|--------|------|-------------|
| 2.1 | GET | `/api/admin/support/tickets` | List support tickets with pagination/search/filter |
| 2.2 | GET | `/api/admin/support/tickets/:id` | Ticket details + customer info + reply history |
| 2.3 | POST | `/api/admin/support/tickets` | Create a support ticket |
| 2.4 | PATCH | `/api/admin/support/tickets/:id` | Update status/priority/assignment/internal notes |
| 2.5 | DELETE | `/api/admin/support/tickets/:id` | Delete ticket (when safe) |

See `PHASE_6_PENDING_ISSUES.md` for proposed `support_tickets` schema.

---

## MODULE 3 — NOTIFICATION MANAGEMENT

| # | Method | Path | Auth | Description | Query Params / Body |
|---|--------|------|------|-------------|---------------------|
| 3.1 | GET | `/api/admin/notifications` | requireAdmin | List notifications with pagination/search/type/read filter | `page`, `pageSize`, `q`, `type` (order/product/payment/delivery/system), `isRead` (true/false) |
| 3.2 | GET | `/api/admin/notifications/:id` | requireAdmin | Notification details | Path param `:id` |
| 3.3 | POST | `/api/admin/notifications` | requireAdmin | Compose/create a notification | `{userId, type, title, message, referenceId?, referenceType?}` |
| 3.4 | PATCH | `/api/admin/notifications/:id` | requireAdmin | Update notification (mark read/unread, edit title/message) | `{isRead?, title?, message?}` |
| 3.5 | DELETE | `/api/admin/notifications/:id` | requireAdmin | Delete a notification | Path param `:id` |

**Response (3.1):** `{ notifications:[{id,userId,type,title,message,referenceId,referenceType,isRead,createdAt,language}], total, page, pageSize, pageCount }`

**DB table:** `notifications`  
**Limitations:** No `language`, `delivery_status`, or template columns (documented gap). `language` defaults to `'en'`.

---

## MODULE 4 — COUPON MANAGEMENT

| # | Method | Path | Auth | Description | Query Params / Body |
|---|--------|------|------|-------------|---------------------|
| 4.1 | GET | `/api/admin/coupons` | requireAdmin | List coupons with pagination/search/status filter | `page`, `pageSize`, `q` (code), `status` (active/inactive) |
| 4.2 | GET | `/api/admin/coupons/:id` | requireAdmin | Coupon details | Path param `:id` |
| 4.3 | POST | `/api/admin/coupons` | requireAdmin | Create coupon | `{couponCode, discountType, discountValue, minimumOrderAmount?, maximumDiscount?, usageLimit?, startDate?, expiryDate?, status?}` |
| 4.4 | PATCH | `/api/admin/coupons/:id` | requireAdmin | Update coupon (activate/deactivate/edit fields) | Any subset of coupon fields |
| 4.5 | DELETE | `/api/admin/coupons/:id` | requireAdmin | Delete coupon — blocked if `used_count > 0` | Path param `:id` |
| 4.6 | POST | `/api/admin/coupons/validate` | requireAdmin | Server-side coupon validation (no discount applied) | `{couponCode, orderAmount}` |

**Response (4.1):** `{ coupons:[{id,couponCode,discountType,discountValue,minimumOrderAmount,maximumDiscount,usageLimit,usedCount,startDate,expiryDate,status,createdAt,isExpired,isUsageExceeded}], total, ... }`  
**Response (4.6):** `{ valid, couponCode, discountType, discountValue, discountAmount, maximumDiscount }` or `{ valid: false, reason }`

**DB table:** `coupons`  
**Validations:** code format (`[A-Z0-9_-]+`), unique code (DB UNIQUE + app check), discount value > 0, percentage <= 100, expiry >= start, usage_limit vs used_count, min order amount, expiry/not-yet-active/inactive checks.

**Limitations:** No per-customer usage limit column, no `coupon_usage_history` table, no `orders.coupon_code` tracking (double-discount not fully enforceable).

---

## MODULE 5 — ADMIN DASHBOARD INTEGRATION

| # | Method | Path | Auth | Description |
|---|--------|------|------|-------------|
| 5.1 | GET | `/api/admin/dashboard/summary` | requireAdmin | Real MySQL counts for Phase 6 summary cards |

**Response:** `{ totalCustomers, activeCustomers, blockedCustomers, openSupportTickets, resolvedTickets, totalNotifications, activeCoupons, couponUsage }`

**DB tables:** `users`, `coupons`, `notifications`  
**Note:** blockedCustomers/openSupportTickets/resolvedTickets are 0 until schema gaps are resolved.

---

## SECURITY / MIDDLEWARE

- Every Phase 6 route is wrapped with `requireAdmin` (server.js:1353) — verifies HMAC session cookie, checks `users.role = 'admin'` via MySQL.
- `requireSeller` (server.js:1305) is NOT used for Phase 6 admin APIs — customer/coupon/notification administration is admin-only.
- Input validation: `normalizeText`, `Number()` parsing, regex for codes/dates, range checks. No raw user input in SQL (parameterized queries via `pool.execute` with `?` placeholders).
- No credentials, passwords, or service-role keys logged or returned.
- IDOR prevention: customer profile endpoint filters `role = 'customer'` and matches by id; coupon/notification endpoints operate by id only (admin scope).

---

**(End of report)**
