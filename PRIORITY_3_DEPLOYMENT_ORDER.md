# PRIORITY_3_DEPLOYMENT_ORDER.md
Project: `C:\Users\saqui\OneDrive\Desktop\constructor`  
Date: 2026-11-18  
Scope: Proposed deployment order for Supabase PostgreSQL schema/RLS artifacts (static, read-only audit). **No SQL executed. No deployment authorized.**

## 1) Verified Deployment Candidates (facts)
| Artifact | Path | Exists | SHA-256 | Role (as written) |
|---|---|---:|---|---|
| Schema candidate | `SUPABASE_FINAL_SCHEMA_CLEANED.sql` | Yes | `656D861DF029E6AEB169A4E4A66359935592F4E697140CF5EDD2F1BDDF616B74` | Creates 24 tables (no RFQ), constraints/indexes, `update_updated_at_column()`, `updated_at` triggers for listed tables, idempotent category seed (`ON CONFLICT DO NOTHING`) |
| Alternate schema | `SUPABASE_FINAL_SCHEMA.sql` | Yes | `9D550D5489F710A730AF5407442DE623CA98E5FCDCE408F793CF62BAAFDB5665` | Different content/hash; **not assumed identical** and **not recommended** over cleaned candidate without re-verification |
| RLS candidate | `SUPABASE_RLS_POLICIES_CLEANED.sql` | Yes | `D1F4DD34BEF4F794280E67CF2569633030DF9A0B9C2468AB0E09DEDFDDFEB753` | Enables RLS on 23 tables, defines helpers and 89 policies; **not compatible with current HMAC auth** and omits `stock_movements` RLS |
| Deployment script | `scripts/deploy-final.sql` | **No** | — | **Missing**; do not invent. Any order relying on it is invalid until provided/verified |
| Migration script | `scripts/migrate-mysql-to-supabase.js` | Yes | `65A864BF3F37D9A32AAE790085C7E5B841C539A0CF5A78FEBBC5B71F6206C893` | Copies 20 MySQL-mapped tables (RFQ excluded); separate phase from schema DDL |

## 2) Preconditions (must be satisfied before any execution; blockers noted)
- [ ] **Explicit deployment approval obtained** (human/change control). **Current status:** not approved.
- [ ] **Target Supabase project confirmed** and backup/snapshot/PITR available (see rollback safety report). MySQL remains untouched.
- [ ] **Schema source frozen:** use only `SUPABASE_FINAL_SCHEMA_CLEANED.sql` for schema DDL unless re-audited.
- [ ] **RLS/auth blockers resolved before RLS deployment:** HMAC cookies do not provide `auth.uid()`; `users.auth_id` mapping not populated (and must not be fabricated). `stock_movements` has no RLS in cleaned file. **Do not deploy RLS for current auth model.**
- [ ] **`USE_SUPABASE_DATABASE` remains `false`** and production APIs not switched (separate cutover decision).
- [ ] **Dry-run in disposable/staging Supabase DB** to validate PostgreSQL compatibility of function/DO-trigger blocks and constraint ordering (not performed in this audit).

## 3) Recommended Execution Order (if/when approved)
### Phase 0 — No-change preparation
1. Preserve immutable copies and SHA-256 hashes of: `SUPABASE_FINAL_SCHEMA_CLEANED.sql`, `SUPABASE_RLS_POLICIES_CLEANED.sql`, `scripts/migrate-mysql-to-supabase.js`, this report set, and MySQL backup `backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql`.
2. Confirm `scripts/deploy-final.sql` status (missing) and replace with documented manual steps only if approved.
3. Document rollback owner, window, and restore procedure.

### Phase 1 — Schema materialization (DDL only)
1. **Execute:** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` against target Supabase PostgreSQL (staging first).
   - Expected effects (as written): create utility function, create 24 tables/constraints/indexes, create/drop-recreate `updated_at` triggers for listed tables, seed default categories with `ON CONFLICT DO NOTHING`.
2. **Do not execute** legacy/alternate schema files in same pass without reconciliation.
3. Run post-deployment verification queries (Section 5) and confirm 24 tables, no RFQ tables, FK/index/trigger presence, no unexpected seed rows (no test users/sellers).

### Phase 2 — RLS (BLOCKED; do not execute now)
1. **Do not run** `SUPABASE_RLS_POLICIES_CLEANED.sql` under current HMAC-only architecture. Prerequisites before any future RLS deployment:
   - Approved auth strategy providing `auth.uid()` context for intended clients (without breaking HMAC production flows).
   - Safe, non-fabricated `users.auth_id` mapping plan and population.
   - RLS coverage added for `stock_movements` (and reviewed) or explicit accepted risk with documented controls.
   - Live policy validation in non-production.
2. If prerequisites are later met and separately approved, apply cleaned RLS after Phase 1 verification, then re-run RLS verification queries.

### Phase 3 — Data migration (separate, later approval)
1. Only after schema is deployed/verified and migration readiness re-confirmed: run `scripts/migrate-mysql-to-supabase.js` (dry-run first, then live if approved). Script migrates **20** MySQL-mapped tables; **does not** populate Supabase-only tables (`brands`, `subcategories`, `specification_definitions`, `product_specifications`).
2. Perform FK/orphan checks, row-count reconciliation, and **sequence `setval` synchronization** for SERIAL/BIGSERIAL PKs after explicit-ID upserts (script does not perform `setval`).
3. Keep `USE_SUPABASE_DATABASE=false` until application cutover is explicitly approved and validated.

### Phase 4 — Post-deployment validation
1. Execute read-only verification queries (Section 5).
2. Validate application-level ownership checks remain enforced (service-role paths bypass RLS).
3. Record applied artifacts, timestamps, hashes, and outcomes.

## 4) Pre-deployment Checklist (condensed)
- [ ] Correct target DB and backup/snapshot ready.
- [ ] `SUPABASE_FINAL_SCHEMA_CLEANED.sql` selected as schema candidate (hash recorded).
- [ ] No DROP/TRUNCATE/DELETE/data-destructive statements beyond intended idempotent trigger recreation and seed upsert behavior (verified in static scan).
- [ ] RFQ tables excluded (`rfq_requests`, `rfq_quotations` absent).
- [ ] No test/demo user/seller/product/order/payment seed inserted by cleaned schema.
- [ ] Staging dry-run completed (assumption until done).
- [ ] RLS not deployed until auth/mapping/`stock_movements` coverage resolved.
- [ ] Migration sequence reset plan (`setval`) prepared.
- [ ] Explicit approval documented.

## 5) Post-deployment Verification Queries (read-only examples)
Run after Phase 1 (and after Phase 2 if ever executed):

```sql
-- Tables (expect 24 public base tables)
SELECT table_name FROM information_schema.tables
WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name;
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema='public' AND table_type='BASE TABLE';

-- RFQ must be absent
SELECT table_name FROM information_schema.tables
WHERE table_schema='public' AND table_name IN ('rfq_requests','rfq_quotations');

-- Key FKs
SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name, rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu ON tc.constraint_name=kcu.constraint_name AND tc.table_schema=kcu.table_schema
JOIN information_schema.referential_constraints rc ON rc.constraint_name=tc.constraint_name AND rc.constraint_schema=tc.table_schema
JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name=tc.constraint_name AND ccu.constraint_schema=tc.table_schema
WHERE tc.constraint_type='FOREIGN KEY' AND tc.table_schema='public'
ORDER BY tc.table_name, kcu.column_name;

-- Indexes, triggers, function
SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public' ORDER BY tablename,indexname;
SELECT event_object_table,trigger_name FROM information_schema.triggers WHERE trigger_schema='public' ORDER BY event_object_table,trigger_name;
SELECT routine_name FROM information_schema.routines WHERE routine_schema='public' AND routine_name='update_updated_at_column';

-- Seed sanity
SELECT id,name,slug FROM public.categories ORDER BY id;
SELECT email FROM public.users WHERE email='seller.test@example.com';
SELECT business_name FROM public.sellers WHERE business_name='Test Build Mart';

-- RLS status (Phase 2 only)
SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname;
SELECT tablename,policyname,roles,cmd FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname;
```

## 6) Dependencies, Warnings, and Blockers
- **Verified facts:** cleaned schema has 24 tables and excludes RFQ; migration script covers 20 MySQL tables with topological ordering and deliveries column mapping; RLS cleaned file has 89 policies over 23 tables and no anon write policies.
- **Warnings:** `scripts/deploy-final.sql` missing; `products.subcategory_id` FK not confirmed in inspected excerpts; `stock_movements` may lack `updated_at` trigger by design but lacks RLS; sequence sync required post-migration; “26-table” claim unsupported by cleaned schema.
- **Blockers:** RLS incompatible with current HMAC auth (`auth.uid()`/`users.auth_id`), `stock_movements` RLS gap, no live execution validation in this audit. **Deployment of RLS must not proceed.** Schema deployment also requires explicit approval and staging validation.