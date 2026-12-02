# PRIORITY 2.2 — Authentication Architecture Recommendation

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 2.2 — HMAC Authentication and Supabase RLS Compatibility  
**Date:** 2026-11-18  
**Scope:** Inspection and design only. No SQL execution. No auth changes. No database modifications.

---

## 1. Current Architecture Summary

| Component | Implementation |
|-----------|----------------|
| **Authentication** | HMAC-SHA256 signed session cookies (`constructor_seller_session`) |
| **Session Payload** | `{ sub: userId (int), exp: unix_timestamp }` |
| **Verification** | `crypto.timingSafeEqual` HMAC verification in `verifySession()` |
| **Middleware** | `requireSeller`, `requireCustomer`, `requireAdmin` — all validate session, query MySQL for role/ownership |
| **Authorization** | Ownership checks in SQL (`seller_id = ?`, `user_id = ?`) at query time |
| **Supabase Client** | Service-role key only (`server/database/supabase.js`) — bypasses RLS entirely |
| **users.auth_id** | Column exists (UUID, nullable) but **NULL for all users** |
| **RLS Policies** | Defined in `SUPABASE_RLS_POLICIES_CLEANED.sql` — depend on `auth.uid()` → `users.auth_id` mapping |

---

## 2. Architecture Options Comparison

### Option A: Keep HMAC Authentication, Enforce Authorization in Backend (RECOMMENDED)

**Description:** Retain existing HMAC-SHA256 session cookies. All authorization remains in Express middleware and repository SQL queries. Supabase service-role client used for any future Supabase reads; RLS policies not relied upon for current auth flow.

| Dimension | Assessment |
|-----------|------------|
| **Security Implications** | ✅ Strong: HMAC-SHA256 with timing-safe comparison, httpOnly/secure/sameSite cookies, 8-hour expiry. Ownership enforced at query layer (defense in depth). No JWT exposure risk. |
| **Implementation Complexity** | ✅ Low: Zero changes to auth. Existing middleware (`requireSeller`, `requireCustomer`, `requireAdmin`) already handles role-based access. Repositories already filter by `seller_id`/`user_id`. |
| **Migration Risks** | ✅ Minimal: No schema changes to `users.auth_id`. No Supabase Auth integration. MySQL remains primary. Supabase migration script uses service-role key (bypasses RLS). |
| **Compatibility with Existing Users** | ✅ Full: All 4 existing users, 2 sellers, sessions continue working. No password/hash migration. No session invalidation. |
| **Frontend Impact** | ✅ None: Cookie-based auth unchanged. No Supabase Auth SDK needed. |
| **Backend Impact** | ✅ None: Current Express middleware + MySQL pool unchanged. Service-role Supabase client optional for new read paths. |
| **Passwords & Sessions** | ✅ Preserved: bcrypt hashes in MySQL `users.password` unchanged. HMAC sessions unaffected. |

**Key Point:** RLS policies in `SUPABASE_RLS_POLICIES_CLEANED.sql` are **not deployed** and **not enforced** for the current HMAC flow. They remain as future-state design artifacts for a hypothetical Supabase Auth migration.

---

### Option B: Introduce Verified Supabase JWT Identity Layer

**Description:** Add Supabase Auth alongside HMAC. On login, also create a Supabase Auth user (or link existing), populate `users.auth_id` with Supabase Auth UUID, issue both HMAC cookie and Supabase JWT. RLS policies become effective for direct Supabase/PostgREST access.

| Dimension | Assessment |
|-----------|------------|
| **Security Implications** | ⚠️ Mixed: Adds JWT attack surface (token theft, replay). Requires secure JWT storage on frontend. Dual auth increases complexity. RLS only effective for JWT-authenticated requests; service-role backend still bypasses RLS. |
| **Implementation Complexity** | ❌ High: Requires Supabase Auth signup/linking flow, `users.auth_id` population for all 4 users, frontend JWT handling (storage, refresh, logout), dual-session synchronization, middleware changes to verify JWT for Supabase calls. |
| **Migration Risks** | ❌ High: Schema change to populate `auth_id`. Risk of orphaned `auth_id` mappings. Existing HMAC sessions must coexist. Supabase Auth email/password vs existing bcrypt hashes. |
| **Compatibility with Existing Users** | ⚠️ Partial: Requires each user to have a Supabase Auth account. Password migration or "magic link" flow needed. Sessions may desync. |
| **Frontend Impact** | ❌ Significant: Add `@supabase/supabase-js`, JWT storage (memory/localStorage), token refresh logic, logout propagation to Supabase Auth. |
| **Backend Impact** | ❌ Significant: New auth middleware for JWT verification, `users.auth_id` population logic, session linking, webhook handling for Supabase Auth events. |
| **Passwords & Sessions** | ⚠️ Changed: Supabase Auth manages its own password hashes (separate from bcrypt). HMAC sessions still work but now dual-maintained. |

**Verdict:** Not recommended. Adds substantial complexity for no immediate benefit — backend already enforces ownership via service-role + explicit SQL checks.

---

### Option C: Migrate Authentication to Supabase Auth

**Description:** Replace HMAC cookies entirely with Supabase Auth JWTs. Remove custom session middleware. Frontend uses Supabase Auth SDK. Backend verifies JWT via `supabase.auth.getUser()` or JWKS. `users.auth_id` becomes primary identity link.

| Dimension | Assessment |
|-----------|------------|
| **Security Implications** | ✅ Strong (if done correctly): Industry-standard auth, built-in MFA, password reset, email verification. RLS policies become fully effective. |
| **Implementation Complexity** | ❌ Very High: Full auth rewrite. Remove `signSession`/`verifySession`/`requireSeller`/`requireCustomer`/`requireAdmin`. Replace with Supabase Auth middleware. Migrate all 4 users + 2 sellers. Frontend rewrite for auth UI. |
| **Migration Risks** | ❌ Very High: Single point of failure during cutover. Session invalidation for all users. Password hash incompatibility (bcrypt → Supabase Auth). `users.auth_id` population for all existing records. |
| **Compatibility with Existing Users** | ❌ Breaking: All users must reset passwords or go through migration flow. Existing sessions invalidated. |
| **Frontend Impact** | ❌ Complete rewrite: Supabase Auth UI components, JWT handling, protected routes, session persistence. |
| **Backend Impact** | ❌ Complete rewrite: Remove custom auth, add JWT verification middleware, update all repositories for `auth.uid()` context (or keep service-role + explicit checks). |
| **Passwords & Sessions** | ❌ Replaced: bcrypt hashes discarded. Supabase Auth manages credentials. |

**Verdict:** Not recommended. Disproportionate effort for current scope. HMAC auth is secure and functional.

---

## 3. Recommendation: **Option A — Keep HMAC Authentication**

### Rationale

1. **No compelling security reason to change** — HMAC-SHA256 with timing-safe verification, secure cookie flags, and short expiry is cryptographically sound.
2. **Backend already enforces authorization correctly** — Every repository query filters by `seller_id` or `user_id` derived from the verified session. Service-role Supabase client bypasses RLS but applies the same ownership logic in SQL.
3. **RLS policies are future-state, not current-state** — They exist as design artifacts for a potential PostgREST/direct-client future. They do not protect the current API because:
   - Current API uses service-role key (bypasses RLS)
   - `auth.uid()` returns NULL for HMAC sessions
   - `users.auth_id` is NULL for all users
4. **Zero migration risk** — No schema changes, no session invalidation, no password migration, no frontend changes.
5. **Supabase migration script works as-is** — Uses service-role key, bypasses RLS, maps MySQL `id` → Supabase `id` directly.

### What This Means for RLS

- **Do not deploy `SUPABASE_RLS_POLICIES_CLEANED.sql`** in the current architecture. It would:
  - Enable RLS on 23 tables
  - Create policies that **never match** because `auth.uid()` is NULL
  - Block all `anon`/`authenticated` PostgREST access (if ever used directly)
  - Have no effect on service-role backend queries
- **Keep RLS policies as documentation** — They represent the intended access model for a future Supabase Auth migration.
- **`stock_movements` RLS gap is moot** — Since RLS is not deployed/enforced, the missing policies are not a current vulnerability.

---

## 4. Implementation Guidance (If Option A Accepted)

| Action | Status |
|--------|--------|
| Deploy `SUPABASE_FINAL_SCHEMA_CLEANED.sql` (schema only) | ✅ Ready — no RLS |
| Deploy `SUPABASE_RLS_POLICIES_CLEANED.sql` | ❌ **Do not deploy** — incompatible with HMAC auth |
| Populate `users.auth_id` | ❌ **Do not populate** — no Supabase Auth integration |
| Use service-role key for all Supabase access | ✅ Current and correct |
| Keep `USE_SUPABASE_DATABASE=false` | ✅ MySQL remains primary |
| Future: If Supabase Auth adopted | Revisit RLS deployment + `auth_id` population |

---

## 5. Security Posture Summary

| Layer | Current State | Assessment |
|-------|---------------|------------|
| Transport | HTTPS (production) + Secure cookies | ✅ Adequate |
| Authentication | HMAC-SHA256, 256-bit secret, timing-safe | ✅ Strong |
| Session Management | 8-hour expiry, httpOnly, sameSite=lax | ✅ Strong |
| Authorization (Backend) | Explicit `seller_id`/`user_id` checks in every query | ✅ Strong (defense in depth) |
| Authorization (Supabase) | Service-role key (bypasses RLS) + explicit SQL filters | ✅ Strong for current use |
| RLS Policies | Defined but not deployed | ✅ Correct — not deployed |
| `stock_movements` Access | Service-role + `seller_id` check in repository | ✅ Covered by backend logic |

---

**Final Recommendation:** Proceed with **Option A**. Archive RLS policies as future-state design. Deploy schema only. Keep HMAC authentication. No changes to auth, sessions, passwords, or `users.auth_id`.

(End of report)