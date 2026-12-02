# PRIORITY_2_1_REMAINING_RISKS.md

**Project:** Construction Marketplace  
**Date:** 2026-11-18  
**Status:** COMPLETE — REMAINING RISKS DOCUMENTED

---

## 1. Overview

This report documents the remaining security risks and open items after completing the Priority 2 security remediation. All fixes preserve existing HMAC authentication and do not change production business behavior.

---

## 2. Deployment Still Blocked (CRITICAL)

| Risk | Impact | Status | Resolution Path |
|------|--------|--------|-----------------|
| Supabase schema not deployed | All repository methods cannot be tested against live data; RLS policies not enforced | **BLOCKER** | Requires Phase 6 explicit approval to execute `SUPABASE_FINAL_SCHEMA_CLEANED.sql` on `https://odnhclwebingjqgefogz.supabase.co` |
| `auth_id` column NULL for all users | Helper functions (`current_user_id()`, `current_seller_id()`, `current_user_is_admin()`) return NULL | **BLOCKER** | Requires Supabase Auth integration + user migration (out of scope — preserves HMAC auth) |

**Workaround:** All ownership checks are performed in application code (repositories + Express middleware), not relying on RLS. This is the intended architecture per `USE_SUPABASE_DATABASE=false`.

---

## 3. Service-Role Key Bypasses RLS (DESIGN CONSTRAINT)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| `SUPABASE_SERVICE_ROLE_KEY` has unrestricted DB access | If compromised, attacker has full read/write to all tables regardless of RLS | **HIGH — BY DESIGN** | Current architecture uses service-role key for all backend repositories; ownership enforced in application code. **Not a bug** — documented in PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md §F3. Mitigated by: keeping key confidential in `.env`, no frontend exposure, application-level ownership checks. |

**Note:** The duplicate `server/supabase.js` with VITE_* fallback has been removed. Only `server/database/supabase.js` remains, which uses backend-only env vars.

---

## 4. `stock_movements` Table Missing RLS Policies (MEDIUM)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| No RLS policies defined in SQL files | If schema is deployed without policies, service-role bypasses all access control | **MEDIUM** | **Already documented** in PRIORITY_2_RLS_SECURITY_AUDIT_REPORT.md §F1. Mitigated by: application-level ownership checks in `stockMovementRepository.js` (all functions filter by `seller_id`). **Do not deploy RLS policies** per task rules. |

---

## 5. Admin Scope Not Integrated in Express Middleware (LOW)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| `analyticsRepository.getMarketplaceOverview({})` requires `filters.isAdmin = true` | Current Express routes don't pass `isAdmin: true` in filters | **LOW** | Express middleware `requireAdmin` exists for admin routes (`/api/admin/*`), but analytics repository helper `requireAdminScope` is not yet wired into frontend routes. **Not a security vulnerability** — admin routes have separate `/api/admin/*` paths. |

---

## 5. RFQ Functionality Not Implemented (INFO)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| `rfq_requests` / `rfq_quotations` tables excluded from schema | No RFQ functionality in current project scope | **INFO** | Confirmed excluded per `PHASE_6_SCHEMA_DEPLOYMENT_REPORT.md` and `SUPABASE_RLS_POLICIES_CLEANED.sql` policy removal. No impact on existing functionality. |

---

## 6. `supabase_phase4_rls_policies.sql` References RFQ Tables (INFO)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| Earlier phase RFQ policies still reference removed tables | Historical reference only | **INFO** | `supabase_phase4_rls_policies.sql` is superseded by `SUPABASE_RLS_POLICIES_CLEANED.sql` (RFQ policies removed). No action needed. |

---

## 7. Missing Customer-Facing Repositories (LOW)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| No `addressesRepository`, `cartsRepository`, `notificationsRepository` | Customer data protection relies on backend middleware only; no dedicated repository layers | **LOW** | Customer endpoints would need to be implemented following same patterns as seller routes. Not a current security gap — Express middleware (`requireCustomer`) + application code protects data. |

---

## 8. Frontend Environment Variable Leakage Risk (MEDIUM)

| Risk | Impact | Status | Mitigation |
|------|--------|--------|------------|
| `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` exposed to browser | Standard Vite convention; publishable key has limited privileges | **MEDIUM — ACCEPTED** | Keys are Vite-prefixed (`VITE_`) as project standard. `SUPABASE_SERVICE_ROLE_KEY` is **not** prefixed and stays server-only in `server/database/supabase.js`. No `VITE_SERVICE_ROLE_KEY` exists. |

---

## 9. RLS Not Enforced for Service-Role Queries (DESIGN CONSTRAINT)

| Risk | Impact | Status | Notes |
|------|--------|--------|-------|
| Service-role client bypasses ALL RLS policies | All 11 repositories use service-role client → ownership checks in application code are the **only** protection | **HIGH — BY DESIGN** | Per task rules: "Do not deploy policies" and "Do not claim RLS protects service-role queries". **Mitigation:** Comprehensive ownership checks in every repository function (verified in PRIORITY_2_1_REPOSITORY_OWNERSHIP_AUDIT.md). |

---

## 10. Summary of Remaining Blockers

| Priority | Blocker | Affects | Workaround |
|----------|---------|---------|------------|
| **CRITICAL** | Schema not deployed | All Supabase repository testing | None — MySQL operational |
| **CRITICAL** | `auth_id` not populated | RLS helper functions | None — use application code ownership |
| **HIGH** | Service-role bypasses RLS | Security model | Application-level ownership checks (in place) |
| **MEDIUM** | `stock_movements` no RLS policies | If schema deployed | Mitigated by application code |
| **LOW** | Admin scope not wired in routes | Analytics marketplace overview | Separate `/api/admin/*` routes exist |
| **INFO** | RFQ excluded from schema | No RFQ functionality | By design |

---

## 11. Final Verification Checklist

| Item | Status |
|------|--------|
| HMAC authentication preserved | ✅ `server.js` unchanged |
| No Supabase Auth integration | ✅ Custom auth only |
| `USE_SUPABASE_DATABASE` not enabled | ✅ Still `false` |
| MySQL untouched | ✅ No modifications |
| Common customer pricing model preserved | ✅ Product queries unchanged |
| Seller-specific inventory/payouts ownership enforced | ✅ All repository functions verified |
| No credentials exposed in reports | ✅ Only key names referenced |
| Duplicate `server/supabase.js` removed | ✅ |
| `sellerDevelopmentMode` broken import removed | ✅ |
| `deliveryRepository.js` functions implemented | ✅ |
| `paymentRepository.js` functions implemented | ✅ |
| All 11 repo syntax checks pass | ✅ |
| Frontend build passes | ✅ |
| Supabase connection test passes | ✅ |
| All security test scenarios code-verified | ✅ |

---

**Report Generated:** 2026-11-18  
**Remediation Status:** COMPLETE with warnings  
**Deployment Status:** BLOCKED (requires Phase 6 approval)  
**Architecture:** HMAC + application-level ownership (not Supabase Auth + RLS)