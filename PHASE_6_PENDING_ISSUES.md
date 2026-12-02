# PHASE_6_PENDING_ISSUES.md

**Project:** Constructor Marketplace  
**Phase:** 6 — Customers, Support, Notifications & Coupons Management  
**Date:** 2026-11-19  
**Status:** Issues documented — NO schema changes executed (pending approval)

---

## 1. Summary of Gaps

| # | Gap | Module | Severity | Schema Change Required? |
|---|-----|--------|----------|-------------------------|
| 1 | `users` table has no `status`/`is_blocked` column | Customer Management | HIGH | Yes — ALTER TABLE users |
| 2 | No `support_tickets` table | Customer Support | HIGH | Yes — CREATE TABLE |
| 3 | No `coupon_usage_history` table / per-customer limit | Coupon Management | MEDIUM | Yes — CREATE TABLE + ALTER coupons |
| 4 | No `orders.coupon_code` column (double-discount prevention) | Coupon Management | MEDIUM | Yes — ALTER TABLE orders |
| 5 | `notifications` table lacks `language`, `delivery_status`, template support | Notification Management | LOW | Yes — ALTER TABLE notifications |
| 6 | No `notification_preferences` table (essential/optional rules) | Notification Management | LOW | Yes — CREATE TABLE |

---

## 2. Gap 1 — Customer Account Status (activate/deactivate/block)

**Current state:** `users` table columns: `id, name, email, password, role, created_at`. No status/blocked column.  
**Impact:** Customer activate/deactivate and block/unblock cannot be implemented. Dashboard "Active Customers" and "Blocked Customers" are hardcoded.

**Proposed schema change:**
```sql
ALTER TABLE users
  ADD COLUMN status ENUM('active','blocked') NOT NULL DEFAULT 'active'
    AFTER role,
  ADD COLUMN blocked_at TIMESTAMP NULL AFTER status,
  ADD COLUMN blocked_reason VARCHAR(255) NULL AFTER blocked_at;
```

**API changes needed after approval:**
- `PATCH /api/admin/customers/:id/status` — set `status`/`blocked`/`blocked_at`/`blocked_reason`
- Customer listing `status` filter support
- Dashboard counts reflect real values

---

## 3. Gap 2 — Support Tickets (entire Module 2)

**Current state:** No `support_tickets` table exists. Module 2 frontend is a gap placeholder only.

**Proposed schema:**
```sql
CREATE TABLE support_tickets (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  subject VARCHAR(200) NOT NULL,
  category ENUM('billing','technical','delivery','account','other') NOT NULL DEFAULT 'other',
  priority ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  status ENUM('open','in_progress','waiting_for_customer','resolved','closed') NOT NULL DEFAULT 'open',
  assigned_to INT NULL,
  customer_message TEXT NOT NULL,
  admin_reply TEXT NULL,
  internal_notes TEXT NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assigned_to) REFERENCES users(id)
);

CREATE INDEX ix_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX ix_support_tickets_status ON support_tickets(status);
CREATE INDEX ix_support_tickets_assigned_to ON support_tickets(assigned_to);
CREATE INDEX ix_support_tickets_created_at ON support_tickets(created_at);
```

**Ticket statuses:** Open, In Progress, Waiting for Customer, Resolved, Closed.

**APIs needed after approval:**
- `GET /api/admin/support/tickets` (list, search, category/priority/status filters)
- `GET /api/admin/support/tickets/:id` (details + customer info + reply history)
- `POST /api/admin/support/tickets` (create)
- `PATCH /api/admin/support/tickets/:id` (status/priority/assignment/notes/reply)
- `DELETE /api/admin/support/tickets/:id` (when safe)

**Frontend:** `SupportManagementPage.jsx` already documents this gap and proposed schema.

---

## 4. Gap 3 — Coupon Usage History & Per-Customer Limit

**Current state:** `coupons` has `usage_limit` (global) and `used_count` (global). No per-customer tracking and no usage history.

**Impact:** Per-customer usage limit cannot be enforced. Coupon usage history not available.

**Proposed schema:**
```sql
CREATE TABLE coupon_usage_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  coupon_id INT NOT NULL,
  user_id INT NOT NULL,
  order_id INT NULL,
  discount_amount DECIMAL(12,2) NOT NULL,
  used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (coupon_id) REFERENCES coupons(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX ix_coupon_usage_coupon_id ON coupon_usage_history(coupon_id);
CREATE INDEX ix_coupon_usage_user_id ON coupon_usage_history(user_id);
CREATE INDEX ix_coupon_usage_used_at ON coupon_usage_history(used_at);

-- Per-customer limit column on coupons (optional alternative to history table)
ALTER TABLE coupons
  ADD COLUMN per_customer_limit INT NULL AFTER usage_limit;
```

**APIs needed after approval:**
- Record usage on coupon redemption (linked to order)
- Enforce `per_customer_limit` per user per coupon
- Expose `coupon_usage_history` in coupon details

---

## 5. Gap 4 — Double-Discount Prevention (orders.coupon_code)

**Current state:** `orders` table has `discount` column but no `coupon_code` tracking. Cannot prevent applying the same coupon twice to one order.

**Proposed schema change:**
```sql
ALTER TABLE orders
  ADD COLUMN coupon_code VARCHAR(50) NULL AFTER discount,
  ADD COLUMN coupon_discount DECIMAL(12,2) NULL DEFAULT 0.00 AFTER coupon_code;

CREATE INDEX ix_orders_coupon_code ON orders(coupon_code);
```

**Logic after approval:**
- On order creation, store `coupon_code` + `coupon_discount`
- Before applying a coupon, check if order already has a `coupon_code` → reject double application

---

## 6. Gap 5 — Notification Language, Delivery Status, Templates

**Current state:** `notifications` columns: `id, user_id, notification_type, title, message, reference_id, reference_type, is_read, created_at`. No language/delivery/template support.

**Proposed schema change:**
```sql
ALTER TABLE notifications
  ADD COLUMN language ENUM('en','hi') NOT NULL DEFAULT 'en' AFTER reference_type,
  ADD COLUMN delivery_status ENUM('pending','sent','delivered','failed') NOT NULL DEFAULT 'pending' AFTER language,
  ADD COLUMN template_code VARCHAR(100) NULL AFTER delivery_status;

CREATE INDEX ix_notifications_language ON notifications(language);
CREATE INDEX ix_notifications_delivery_status ON notifications(delivery_status);
```

**English/Hindi:** UI already supports EN/HI i18n. DB `language` column would allow per-notification language storage and template selection.

---

## 7. Gap 6 — Notification Preferences (essential vs optional)

**Current state:** No preferences table. "Essential notifications cannot be disabled; optional follow preferences" rule not enforceable.

**Proposed schema:**
```sql
CREATE TABLE notification_preferences (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  category ENUM('order','seller','payment','delivery','account','promotional') NOT NULL,
  is_enabled TINYINT(1) NOT NULL DEFAULT 1,
  is_essential TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE KEY uq_notification_preferences_user_category (user_id, category)
);
```

**Logic:** Essential categories (`is_essential=1`) cannot be disabled by user; optional categories follow `is_enabled`.

---

## 8. Approval Checklist (for executing schema changes)

Before any schema change is executed:

- [ ] Explicit user approval obtained for each `ALTER TABLE` / `CREATE TABLE`
- [ ] MySQL backup taken (`backups/construction_marketplace_*.sql`)
- [ ] Schema change tested on a non-production copy first
- [ ] Phase 6 APIs updated to use new columns/tables
- [ ] Frontend updated to reflect real (not hardcoded) values
- [ ] `PHASE_6_TEST_RESULTS.md` updated with authenticated (200) end-to-end results
- [ ] No existing customer/seller/admin functionality broken (regression verified)

---

**(End of report)**
