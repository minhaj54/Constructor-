# PHASE_6_SECURITY_AUDIT.md

**Project:** Constructor Marketplace  
**Phase:** 6 — Customers, Support, Notifications & Coupons Management  
**Date:** 2026-11-19  
**Scope:** Security review of Phase 6 backend APIs and frontend pages  
**Database:** MySQL `construction_marketplace` (production, untouched)

---

## 1. Authentication & Authorization

| Requirement | Status | Evidence |
|-------------|--------|----------|
| HMAC-SHA256 session auth preserved | ✅ | Existing `signSession`/`verifySession` in server.js:126-158 unchanged; uses `crypto.createHmac('sha256', AUTH_TOKEN_SECRET)` with `crypto.timingSafeEqual` |
| Admin-only access to Phase 6 APIs | ✅ | Every Phase 6 route wrapped with `requireAdmin` (server.js:1353) — verifies session + `users.role = 'admin'` via MySQL |
| No `requireSeller` misuse | ✅ | Phase 6 admin APIs do not use `requireSeller`; customer/coupon/notification administration is admin-only |
| Session cookie secure flags | ✅ | `httpOnly`, `sameSite: lax`, `secure` in production, `path: '/'` (server.js:160-167) |
| Credentials never logged/returned | ✅ | No passwords, session secrets, or service-role keys in API responses or console output |
| No Supabase/service-role key usage | ✅ | Phase 6 uses MySQL pool only; no `@supabase/supabase-js` import in Phase 6 routes |

---

## 2. Input Validation

| Validation | Status | Implementation |
|------------|--------|----------------|
| Parameterized queries (no SQL injection) | ✅ | All Phase 6 queries use `pool.execute(sql, [...params])` with `?` placeholders |
| Coupon code format | ✅ | Regex `/^[A-Z0-9_-]+$/` on create/update |
| Coupon code uniqueness | ✅ | DB `UNIQUE` on `coupon_code` + app-level pre-check |
| Discount value > 0 | ✅ | `Number.isFinite` and `> 0` check |
| Percentage <= 100 | ✅ | Check when `discount_type === 'percentage'` |
| Minimum order amount >= 0 | ✅ | Numeric range check |
| Maximum discount >= 0 | ✅ | Numeric range check |
| Usage limit positive integer | ✅ | `Number.isInteger` and `>= 1` |
| Expiry date >= start date | ✅ | String comparison on YYYY-MM-DD |
| Date format YYYY-MM-DD | ✅ | Regex `/^\d{4}-\d{2}-\d{2}$/` |
| Integer ID params | ✅ | `Number.isInteger(id) && id >= 1` |
| Text length limits | ✅ | `normalizeText(value, maxLength)` |
| Required fields present | ✅ | 400 responses for missing title/message/userId etc. |

---

## 3. IDOR & Unauthorized Data Access Prevention

| Control | Status | Implementation |
|---------|--------|----------------|
| Customer profile scoped to `role='customer'` | ✅ | `WHERE id = ? AND role = 'customer'` (server.js customer details route) |
| Coupon/notification ops by id only (admin scope) | ✅ | Routes require admin session; no user-id-based bypass |
| Coupon delete blocked when used | ✅ | `used_count > 0` → 409, forcing deactivation instead |
| No cross-tenant data leakage | ✅ | All reads are admin-scoped; no customer-specific filtering bypass |
| Pagination bounded | ✅ | `page`/`pageSize` parsed as integers, default 20, offset-based |

---

## 4. Coupon Business Rule Enforcement (server-side)

| Rule | Status | Enforcement |
|------|--------|-------------|
| Expired coupons rejected | ✅ | `expiry_date < now` → `valid: false` |
| Inactive coupons rejected | ✅ | `status !== 'active'` → `valid: false` |
| Not-yet-active coupons rejected | ✅ | `start_date > now` → `valid: false` |
| Usage limit exceeded rejected | ✅ | `used_count >= usage_limit` → `valid: false` |
| Minimum order not met rejected | ✅ | `orderAmount < minimum_order_amount` → `valid: false` |
| Duplicate coupon codes prevented | ✅ | DB UNIQUE + app pre-check (409) |
| Invalid discount values rejected | ✅ | Value > 0, percentage <= 100 |
| No client-side discount application | ✅ | `/validate` returns discount amount; application applies it server-side |
| Double discount on same order | ⚠️ GAP | No `orders.coupon_code` column — documented in PHASE_6_PENDING_ISSUES.md |

---

## 5. Notification Business Rules

| Rule | Status | Enforcement |
|------|--------|-------------|
| Essential vs optional preferences | ⚠️ GAP | No `notification_preferences` table — documented |
| Language (EN/HI) support | ⚠️ Partial | UI i18n only; no DB `language` column (defaults to `'en'`) |
| No email/WhatsApp claims | ✅ | No delivery integration; persistence in MySQL only |
| Read/unread persistence | ✅ | `is_read` column, PATCH toggle |

---

## 6. Frontend Security

| Control | Status | Implementation |
|---------|--------|----------------|
| Session cookie sent with requests | ✅ | `api()` helper uses `credentials: 'include'` |
| No secrets in frontend | ✅ | No `SUPABASE_SERVICE_ROLE_KEY`, no passwords, no tokens in `src/` |
| Input reflected safely | ✅ | User-supplied text rendered as JSX text (no `dangerouslySetInnerHTML`) |
| Confirmation for destructive actions | ✅ | Delete coupons/notifications use modal confirmation |
| Disabled states during mutations | ✅ | `saving` flag disables submit buttons |
| Error handling without leak | ✅ | Errors shown generically; no stack traces or DB details to UI |

---

## 7. Files Not Modified (security boundary)

- `server.js` existing routes — untouched (only new Phase 6 routes added)
- `server/database/supabase.js` — untouched (Supabase unused by Phase 6)
- `.env` — untouched (no new secrets added)
- Existing customer/seller/admin routes — untouched (regression verified via health check + route mount test)

---

## 8. Residual Risks (documented, not mitigated without schema approval)

| Risk | Severity | Mitigation Required |
|------|----------|---------------------|
| No `users.status`/`is_blocked` column | MEDIUM | Add column to `users`; implement activate/deactivate/block |
| No `support_tickets` table | MEDIUM | Create table; implement support APIs |
| No `coupon_usage_history` / per-customer limit | MEDIUM | Create table; track per-customer coupon redemption |
| No `orders.coupon_code` tracking | MEDIUM | Add column; prevent double discount on same order |
| No notification `language`/`delivery_status`/templates | LOW | Add columns/tables as needed |

See `PHASE_6_PENDING_ISSUES.md` for proposed schemas.

---

**(End of report)**
