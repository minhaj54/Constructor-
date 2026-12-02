# Phase 8.3.2 Product Catalogue Report

**Project:** Construction Marketplace
**Phase:** 8.3.2 — Product Catalogue PostgreSQL Query Migration
**Date:** 2026-11-18
**Status:** COMPLETE

---

## 1. Prerequisite Verification

| Prerequisite | Status | Evidence |
|---|---|---|
| Phase 8.2 PostgreSQL connection module exists | PASS | `server/database/supabase.js` — `isReady(): true`, WebSocket polyfill applied for Node.js v20 |
| Phase 8.2 connection test passes | PASS | `server/database/test-supabase-connection.js` — `[PASS] Successfully accessed table 'users'` |
| Supabase schema target tables exist | PASS | `SUPABASE_FINAL_SCHEMA.sql` — products, categories, brands, subcategories, sellers, product_images all defined |
| Column names verified against schema | PASS | All target columns confirmed in schema (see Section 5) |
| `pg` package not required | PASS | Uses existing `@supabase/supabase-js` client (already installed, `^2.119.0`) |

No prerequisite is missing or FAIL. Proceeding with implementation.

---

## 2. Actual Product Routes Inspected

The following product-related routes exist in `server.js` and continue to use MySQL (`pool`):

| Route | Method | Line | Purpose | Database |
|---|---|---|---|---|
| `/api/products` | GET | 1238 | Customer product listing (approved products) | MySQL |
| `/api/admin/products` | GET | 1099 | Admin product listing with status/search/sort/pagination | MySQL |
| `/api/admin/products/:id/approval` | PATCH | 1175 | Admin product approval workflow | MySQL |
| `/api/seller/products` | GET | 1560 | Seller's own products with images | MySQL |
| `/api/seller/products` | POST | 1856 | Seller product creation | MySQL |
| `/api/seller/products/:id` | PATCH | 1875 | Seller product update | MySQL |
| `/api/seller/products/:id` | DELETE | 1922 | Seller product deletion | MySQL |
| `/api/product-pricing` | GET | 807 | Product pricing schema check | MySQL |
| `/api/product-specifications-schema` | GET | 811 | Product specifications schema check | MySQL |

**Existing behavior documented:**
- Customer listing (`/api/products`): Filters `status = 'approved'`, joins categories, selects primary image via correlated subquery, orders by `product_name ASC`, computes `discountPercent` from MRP/discount_price
- Admin listing (`/api/admin/products`): Status filter, text search (name/SKU/business_name), sortable by id/name/sku/price/stock/status/createdAt/updatedAt/category, pagination (LIMIT/OFFSET), brand join when schema ready
- Seller listing (`/api/seller/products`): Filtered by `seller_id`, joins categories and inventory, selects primary image and all image URLs, counts order_items, orders by `created_at DESC`

---

## 3. MySQL Queries Identified

Key MySQL product queries in `server.js` that the PostgreSQL repository mirrors:

**Customer listing** (line 1241):
```sql
SELECT p.id, p.product_name AS name, p.sku, p.description, p.price,
       p.discount_price AS discountPrice, p.mrp AS mrp,
       p.stock_quantity AS stock,
       COALESCE(i.available_quantity, p.stock_quantity, 0) AS availableQuantity,
       p.min_order_quantity AS minimumOrderQuantity, p.unit, p.status,
       p.created_at AS createdAt, c.id AS categoryId, c.name AS category,
       c.slug AS categorySlug,
       (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
        ORDER BY pi.is_primary DESC, pi.id ASC LIMIT 1) AS image
FROM products p
JOIN categories c ON c.id = p.category_id
LEFT JOIN inventory i ON i.product_id = p.id
WHERE p.status = 'approved'
ORDER BY p.product_name ASC
```

**Admin listing** (line 1133):
```sql
SELECT p.id, p.product_name AS name, p.sku, p.description, p.price,
       p.stock_quantity AS stock, p.unit, p.status, p.category_id AS categoryId,
       c.name AS category, p.brand_id AS brandId, p.subcategory_id AS subcategoryId,
       p.created_at AS createdAt, p.updated_at AS updatedAt,
       s.id AS sellerId, s.business_name AS sellerBusinessName
FROM products p
JOIN categories c ON c.id = p.category_id
JOIN sellers s ON s.id = p.seller_id
JOIN users u ON u.id = s.user_id
LEFT JOIN brands b ON b.id = p.brand_id
WHERE [conditions]
ORDER BY [sort] [dir]
LIMIT ? OFFSET ?
```

**Seller listing** (line 1566):
```sql
SELECT p.id, p.product_name AS name, p.sku, p.description, p.price,
       p.discount_price AS discountPrice, p.stock_quantity AS stock,
       p.unit, p.status, p.category_id AS categoryId, c.name AS category,
       p.min_order_quantity AS minimumOrderQuantity,
       i.available_quantity AS availableQuantity,
       (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id
        ORDER BY pi.is_primary DESC, pi.id ASC LIMIT 1) AS image,
       (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id) AS orderCount
FROM products p
JOIN categories c ON c.id = p.category_id
LEFT JOIN inventory i ON i.product_id = p.id
WHERE p.seller_id = ?
ORDER BY p.created_at DESC, p.id DESC
```

None of these MySQL queries were modified.

---

## 4. PostgreSQL Repository Implementation

**File:** `server/repositories/productRepository.js`

**Methods implemented (all read-only SELECT):**

| Method | Supabase Query Pattern |
|---|---|
| `getProducts()` | `from('products').select(...)` with optional filters: status, categoryId, brandId, subcategoryId, minPrice, maxPrice, q (search) |
| `getProductById(id)` | `.eq('id', id).maybeSingle()` |
| `searchProducts(q)` | `.or('product_name.ilike...,sku.ilike...')` with status = 'approved' |
| `getProductsByCategory(id)` | Delegates to `getProducts()` with `categoryId` |
| `getProductsByBrand(id)` | Delegates to `getProducts()` with `brandId` |
| `getProductsBySubcategory(id)` | Delegates to `getProducts()` with `subcategoryId` |
| `getProductsByPriceRange(min, max)` | Delegates to `getProducts()` with `minPrice`/`maxPrice` |

**Key design decisions:**
- Uses `@supabase/supabase-js` query builder (parameterized, SQL-injection safe) instead of raw SQL with `$1` placeholders, since `pg` is not installed and no direct PostgreSQL connection string exists in `.env`
- `baseProductQuery()` selects all product columns plus joined categories, brands, subcategories, product_images, and product_specifications
- `normalizeProduct()` converts Supabase snake_case rows to camelCase shape matching existing MySQL route output
- Primary image selected from `product_images` array (is_primary first, then by id)
- All methods check `isReady()` before querying; throw 503 if Supabase not configured
- No INSERT, UPDATE, DELETE, or UPSERT operations

---

## 5. Column Mapping

| Supabase Column | Type | Output Alias | Notes |
|---|---|---|---|
| `products.id` | SERIAL PK | `id` | |
| `products.seller_id` | INT FK | `sellerId` | References sellers(id) |
| `products.category_id` | INT FK | `categoryId` | References categories(id) |
| `products.brand_id` | INT FK | `brandId` | References brands(id), nullable |
| `products.subcategory_id` | INT | `subcategoryId` | References subcategories(id), nullable |
| `products.product_name` | VARCHAR(200) | `name` | |
| `products.slug` | VARCHAR(220) | `slug` | Unique |
| `products.sku` | VARCHAR(100) | `sku` | Unique |
| `products.description` | TEXT | `description` | |
| `products.price` | NUMERIC(12,2) | `price` | |
| `products.discount_price` | NUMERIC(12,2) | `discountPrice` | Nullable |
| `products.mrp` | NUMERIC(12,2) | `mrp` | Nullable |
| `products.effective_price` | NUMERIC(12,2) | `effectivePrice` | Supabase-only |
| `products.stock_quantity` | INT | `stock` | Default 0 |
| `products.unit` | VARCHAR(50) | `unit` | Default 'pcs' |
| `products.min_order_quantity` | INT | `minimumOrderQuantity` | Default 1 |
| `products.status` | VARCHAR(20) | `status` | pending/approved/rejected/inactive |
| `products.created_at` | TIMESTAMPTZ | `createdAt` | |
| `products.updated_at` | TIMESTAMPTZ | `updatedAt` | |
| `categories.id` | SERIAL PK | `categoryId` | Via join |
| `categories.name` | VARCHAR(100) | `category` | Via join |
| `categories.slug` | VARCHAR(120) | `categorySlug` | Via join |
| `brands.id` | SERIAL PK | `brandId` | Via join, nullable |
| `brands.name` | VARCHAR(150) | `brandName` | Via join |
| `subcategories.id` | SERIAL PK | `subcategoryId` | Via join |
| `subcategories.name` | VARCHAR(150) | `subcategory` | Via join |
| `product_images.image_url` | TEXT | `image` / `imageUrls` | Primary + all images |

All columns exist in `SUPABASE_FINAL_SCHEMA.sql`. No missing or incompatible columns.

---

## 6. Search and Filtering Implementation

**Search** (`searchProducts`, `getProducts` with `q`):
- Uses supabase-js `.or()` with `ilike` operator on `product_name` and `sku`
- Wraps input in `%...%` wildcards for LIKE matching
- Value passed through supabase-js parameterization (no raw SQL concatenation)

**Filters:**
- `status` — exact match on `products.status` (default: `'approved'` for customer listing)
- `categoryId` — exact match on `products.category_id`
- `brandId` — exact match on `products.brand_id`
- `subcategoryId` — exact match on `products.subcategory_id`
- `minPrice` / `maxPrice` — `gte`/`lte` on `products.price`

---

## 7. Sorting and Pagination

**Sorting:**
- `SORT_ALLOWLIST` maps 9 API-facing keys to Supabase column names: id, name, sku, price, stock, status, createdAt, updatedAt, category
- `resolveSort(sort, dir)` validates against allowlist; throws 400 for invalid fields
- Default sort: `product_name ASC`
- Direction validated as `asc` or `desc`

**Pagination:**
- `resolvePagination(page, pageSize)` enforces `page >= 1`, `pageSize <= 100`, default 20
- Uses supabase-js `.range(offset, offset + pageSize - 1)`
- Returns `total` count via `{ count: 'exact' }` header

---

## 8. Product Image Relationship

**Table:** `product_images` (id, product_id, image_url, is_primary, created_at)

**Implementation:**
- Joined in `baseProductQuery()` via `product_images(image_url, is_primary, created_at)`
- `normalizeProduct()` extracts:
  - `image` — primary image (`is_primary === true`, first match) or first image or null
  - `imageUrls` — array of all image URLs for the product
- Matches existing MySQL behavior (primary image subquery in `/api/products` and `/api/seller/products`)

**No image file migration** — Supabase Storage integration is a separate task. Local image storage unchanged.

---

## 9. Business Logic Preservation

| Logic | Preserved? | Implementation |
|---|---|---|
| Common customer-facing price across sellers | YES | `price` field from products table, no seller-specific pricing |
| MRP and discount_price logic | YES | `mrp`, `discount_price` fields; `calculateDiscountPercent()` from `server/productPricing.js` reused by callers |
| Product approval workflow | YES | `status` field (pending/approved/rejected/inactive); customer listing filters `status = 'approved'` |
| Active/inactive status | YES | `status` field supports 'inactive' value |
| Seller ownership | YES | `seller_id` FK references sellers(id) |
| Product image relationships | YES | `product_images` join with primary image selection |
| Category and brand relationships | YES | Joins to categories, brands, subcategories tables |
| Product specifications | YES | `product_specifications` join included in base query |

**Not introduced:**
- No seller-specific customer prices
- No invented discount values
- No changed product IDs
- No fake products or sellers

---

## 10. Security Review

| Concern | Status | Details |
|---|---|---|
| SQL injection | PASS | Supabase query builder parameterizes all values; no string concatenation of untrusted input into SQL |
| Sort injection | PASS | Sort fields validated against `SORT_ALLOWLIST` (9 explicit keys) |
| Direction injection | PASS | Direction validated as `asc`/`desc` only |
| Pagination bounds | PASS | `page >= 1`, `pageSize <= 100` enforced |
| Credential exposure | PASS | No credentials logged; service-role key used only in server module (`server/database/supabase.js`) |
| Service-role key in frontend | PASS | `SUPABASE_SERVICE_ROLE_KEY` not referenced in any `src/` file or VITE-prefixed variable |
| Read-only | PASS | No INSERT/UPDATE/DELETE/UPSERT in repository |
| MySQL unchanged | PASS | Existing MySQL pool and routes untouched |

---

## 11. Tests and Results

| Test | Result | Details |
|---|---|---|
| Node.js syntax check — `server/database/supabase.js` | PASS | `node --check` clean |
| Node.js syntax check — `server/database/test-supabase-connection.js` | PASS | `node --check` clean |
| Node.js syntax check — `server/repositories/productRepository.js` | PASS | `node --check` clean |
| Node.js syntax check — `server.js` | PASS | `node --check` clean |
| Supabase module import test | PASS | `isReady(): true`, client initialized |
| Supabase connection test (SELECT-only) | PASS | `[PASS] Successfully accessed table 'users'` |
| Product repository import test | PASS | All 7 methods + helpers exported |
| Sort allowlist validation | PASS | Invalid fields throw 400; valid fields resolve correctly |
| Pagination validation | PASS | Page/pageSize bounds enforced |
| Frontend build (`npm run build`) | PASS | Built successfully (chunk size warning only) |
| MySQL routes unchanged | PASS | No modifications to `server.js` |

---

## 12. Files Created and Modified

**Created:**
- `server/repositories/productRepository.js` — PostgreSQL read-only product repository

**Modified:**
- `server/database/supabase.js` — Added WebSocket polyfill for Node.js v20 compatibility
- `server/database/test-supabase-connection.js` — Added WebSocket polyfill for Node.js v20 compatibility

**Not modified:**
- `server.js` — MySQL pool and all existing routes untouched
- `.env` — No changes
- `src/` — No frontend changes
- Any `.sql` schema files — No schema execution

---

## 13. Remaining Issues

1. **`USE_SUPABASE_DATABASE` feature flag:** The repository exports functions but does not read a `USE_SUPABASE_DATABASE` flag. Callers must explicitly choose to use the repository. No silent database switching occurs. (Per Phase 8.3.2 rules, this flag remains `false` and production routes stay on MySQL.)

2. **Direct PostgreSQL connection via `pg`:** The task mentions `pg.Pool` but `pg` is not installed and no direct PostgreSQL connection string exists in `.env`. The repository uses `@supabase/supabase-js` instead, which connects to Supabase PostgreSQL over HTTPS. This is functionally equivalent for read-only queries.

3. **Phase 8.2 / 8.3.1 reports:** Formal report documents for Phase 8.2 and Phase 8.3.1 were not found in the repository. Prerequisites were verified directly (module initialization, connection test, schema inspection).

4. **Future integration:** To use this repository in production routes, callers must import `server/repositories/productRepository.js` and call its methods. No routes have been switched to PostgreSQL (per safety rules).

---

**Overall Status: PASS**

Phase 8.3.2 is complete. The product catalogue PostgreSQL repository is implemented, read-only, secure, and ready for future integration behind the `USE_SUPABASE_DATABASE = false` feature flag.
