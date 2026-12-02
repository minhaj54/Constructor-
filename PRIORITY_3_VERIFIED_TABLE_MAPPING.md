# PRIORITY_3_VERIFIED_TABLE_MAPPING.md
Project: `C:\Users\saqui\OneDrive\Desktop\constructor`  
Date: 2026-11-18  
Scope: Static mapping verification (no DB writes, no migration executed).

## 1) Sources Compared (verified)
- **Supabase schema (cleaned, inspected):** `SUPABASE_FINAL_SCHEMA_CLEANED.sql` — 24 `CREATE TABLE IF NOT EXISTS` tables (includes 4 Supabase-only, includes `stock_movements`, no RFQ). SHA-256 `656D861DF029E6AEB169A4E4A66359935592F4E697140CF5EDD2F1BDDF616B74`.
- **Supabase schema (alternate):** `SUPABASE_FINAL_SCHEMA.sql` — 24 tables (same set by name in scan), different SHA-256 `9D550D5489F710A730AF5407442DE623CA98E5FCDCE408F793CF62BAAFDB5665`. Not assumed identical.
- **MySQL backup:** `backups/construction_marketplace_2026-11-15T13-19-10-230Z.sql` — CREATE TABLE list includes 22 tables total, including `rfq_requests`, `rfq_quotations` (excluded from core Supabase target/migration per policy). SHA-256 `E0C7488B84497871749A4EEDD365D02AA323E4B031F60BD82F1518A5130DE3E0`.
- **Migration script:** `scripts/migrate-mysql-to-supabase.js` — `TABLE_CONFIGS` defines **20** migration tables (MySQL → Supabase). SHA-256 `65A864BF3F37D9A32AAE790085C7E5B841C539A0CF5A78FEBBC5B71F6206C893`.
- **App usage (sampled):** server repositories query `products`, `categories`, `brands`, `subcategories`, `product_specifications`, `product_images`, `seller_payouts`, `stock_movements`, `inventory`, `deliveries`, payments/orders chains (static inspection).

## 2) Count Reconciliation (verified)
| Category | Count | Basis |
|---|---:|---|
| MySQL backup tables (all) | 22 | `CREATE TABLE` names in backup (includes RFQ) |
| MySQL tables mapped by migration script | 20 | `TABLE_CONFIGS` entries |
| RFQ tables excluded from core migration/schema | 2 | `rfq_requests`, `rfq_quotations` present in MySQL, absent from cleaned Supabase schema and script |
| Supabase-only tables in cleaned schema | 4 | `brands`, `subcategories`, `specification_definitions`, `product_specifications` |
| Supabase cleaned schema total tables | 24 | 20 migrated targets + 4 Supabase-only (no RFQ) |
| “26-table” claim in some narratives | N/A | **Not supported** by inspected cleaned schema file (24). **Assumption mismatch / missing info** if referring to this candidate. |

## 3) Verified Mapping Table
Notes: “Migration Included?” refers to `scripts/migrate-mysql-to-supabase.js` `TABLE_CONFIGS`. Supabase-only tables have no MySQL source in that script.

| MySQL Table | Supabase Table | Migration Included? | Reason if Excluded |
|---|---|---:|---|
| users | users | Yes | — |
| sellers | sellers | Yes | — |
| categories | categories | Yes | — |
| — (no MySQL source table) | brands | No | Supabase-only table (not in MySQL backup); no MySQL source in migration script TABLE_CONFIGS. |
| — (no MySQL source table) | subcategories | No | Supabase-only table; no MySQL source in migration script TABLE_CONFIGS. |
| — (no MySQL source table) | specification_definitions | No | Supabase-only table; no MySQL source in migration script TABLE_CONFIGS. |
| — (no MySQL source table) | product_specifications | No | Supabase-only table; no MySQL source in migration script TABLE_CONFIGS. |
| products | products | Yes | — |
| product_images | product_images | Yes | — |
| inventory | inventory | Yes | — (conflict column in script: `product_id`) |
| addresses | addresses | Yes | — |
| carts | carts | Yes | — |
| cart_items | cart_items | Yes | — |
| orders | orders | Yes | — |
| order_items | order_items | Yes | — |
| payments | payments | Yes | — |
| deliveries | deliveries | Yes | — (column renames applied in script mapping) |
| delivery_status_history | delivery_status_history | Yes | — |
| reviews | reviews | Yes | — |
| notifications | notifications | Yes | — |
| product_approvals | product_approvals | Yes | — |
| seller_payouts | seller_payouts | Yes | — |
| coupons | coupons | Yes | — |
| stock_movements | stock_movements | Yes | — (present in cleaned schema and in migration TABLE_CONFIGS) |
| rfq_requests | — (not in cleaned Supabase schema) | No | **Excluded from core migration/schema by policy** (RFQ workflow out of scope). Present in MySQL backup only. |
| rfq_quotations | — (not in cleaned Supabase schema) | No | **Excluded from core migration/schema by policy** (RFQ workflow out of scope). Present in MySQL backup only. |

## 4) Column/Mapping Notes (verified from script, high-level)
- **Default mapping:** 1:1 for most tables.
- **Renames (`deliveries`):** `delivery_partner → delivery_agent_name`, `delivery_phone → delivery_agent_phone`, `tracking_id → tracking_number`, `estimated_delivery → estimated_delivery_date`.
- **Boolean conversions configured:** `addresses.is_default`, `product_images.is_primary`, `notifications.is_read` (TINYINT→boolean intent in script).
- **Timestamp normalization:** configured per table for created/updated/paid/reviewed/added/estimated/delivered fields as applicable.
- **Conflicts/upserts:** primary conflict on `id` for most; `inventory` uses `product_id`.

## 5) Gaps, Assumptions, Missing Information
- **Assumption:** Supabase-only tables (`brands`, `subcategories`, `specification_definitions`, `product_specifications`) will be populated by application/admin flows or separate seed/migration not covered by this MySQL copy script. Script does not import them.
- **Missing info:** Full per-column parity diff between MySQL backup DDL and cleaned Supabase DDL for all 20 migrated tables (types/lengths/nullability/defaults) not exhaustively enumerated in this report; spot checks performed.
- **Warning:** If application expects all 24 Supabase tables to be populated before cutover, data sources for the 4 Supabase-only tables must be planned separately.
- **Warning:** “26-table schema” claim is not traceable to `SUPABASE_FINAL_SCHEMA_CLEANED.sql`. Use 24-table cleaned schema as the verified artifact unless another file is identified.