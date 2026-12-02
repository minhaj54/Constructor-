# Phase 5 Storage Audit — Product Images

**Project:** Construction Marketplace  
**Date:** November 17, 2026  
**Status:** Draft — awaiting approval before implementation

## 1. Current Implementation Summary

Product images are stored on the local server filesystem using Multer disk storage. Images are validated by file extension, MIME type, and magic-byte signature before being written to disk under `.local-storage/product-images/seller-{sellerId}/`. Image URLs are stored as `/api/product-images/{sellerId}/{filename}` in the MySQL `product_images` table and served through an Express route that performs seller/product authorization checks.
## 2. Existing Source Files Inspected
## 3. Backend Routes & Middleware
## 4. Core Storage Logic (`server/productImageStorage.js`)
## 5. Frontend Implementation (`SellerPanelPage.jsx`)
## 6. Database Schema (MySQL `construction_marketplace`)
## 7. Existing Local Image Files
## 8. Supabase Configuration Status
## 9. Security Observations
## 10. Gaps vs. Supabase Storage Migration

| Area | Current State | Required for Supabase Storage |
|------|---------------|------------------------------|
| Storage bucket | None | `product-images` bucket (public read) |
| Backend SDK client | `server/supabase.js` exists but uses publishable key fallback | Must use `SUPABASE_SERVICE_ROLE_KEY` for admin operations |
| Upload route | Multer disk → local file → DB URL | Stream buffer → Supabase Storage → DB URL |
| Delete route | Local `fs.unlink()` | Supabase Storage `remove()` |
| Image serving | Express `sendFile()` local path | Public Supabase Storage URL or signed URL |
| Orphan cleanup | Local fs unlink on DB dereference | Supabase Storage remove on DB dereference |
| Frontend URL format | `/api/product-images/{sellerId}/{filename}` | Supabase Storage public URL |
| Env vars | Service-role key missing | Must add `SUPABASE_SERVICE_ROLE_KEY` to `.env` |
---

- **Strengths:** Seller ownership enforced on upload; path traversal prevented; magic-byte signature validation; production image serving disabled; service-role key not in frontend bundles.
- **Gaps:** `SUPABASE_SERVICE_ROLE_KEY` not configured; no Supabase Storage bucket exists yet; no RLS on Supabase Storage (buckets not provisioned); local storage disabled in production (`503`).
- **No secrets exposed** in frontend code or this report.

| Variable | Value | Status |
|----------|-------|--------|
| `SUPABASE_URL` | `https://odnhclwebingjqgefogz.supabase.co` | Configured in `.env` |
| `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Configured in `.env` |
| `VITE_SUPABASE_URL` | Same as above | Configured in `.env` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Same as above | Configured in `.env` |
| `SUPABASE_SERVICE_ROLE_KEY` | **NOT SET** | Missing from `.env` — required for backend-only Storage write/delete |

**Risk:** Backend cannot write to Supabase Storage without `SUPABASE_SERVICE_ROLE_KEY`. Frontend must never hold the service-role key.

- Directory `.local-storage/product-images/` does not currently exist on disk.
- No local image files are present.
- Existing product data uses external hosted image URLs (unsplash.com) in `baseProducts` / category page data; no local file-backed images in current database records (to be confirmed against live MySQL).

**`product_images` table:**
- `id INT PK AUTO_INCREMENT`
- `product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE`
- `image_url TEXT NOT NULL`
- `is_primary BOOLEAN DEFAULT FALSE`
- `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

**`products` table:** No image column; images live exclusively in `product_images`.

**Supabase schema (`supabase_schema.sql`)** mirrors the same `product_images` table definition with PostgreSQL types (`SERIAL`, `TIMESTAMP WITH TIME ZONE`, `BOOLEAN`).

| Feature | Implementation |
|---------|---------------|
| Image upload | `XMLHttpRequest` POST to `/api/seller/products/{id}/images` with `FormData` (field name `images`) |
| Upload progress | XHR `upload` progress event → `setImageUploadProgress()` |
| Multiple file selection | `<input type="file" accept=".jpg,.jpeg,png,webp" multiple>` |
| Drag & drop | `onDrop` handler on dropzone div |
| Hosted image URL | Text input + "Add URL" button; validated as http/https URL |
| File preview | `URL.createObjectURL(file)` for local files; direct URL for hosted/uploaded images |
| Primary image | First array element = primary; `makePrimaryProductImage(index)` moves selected image to index 0 |
| Remove image | `removeProductImage(index)` revokes object URL + filters array |
| Max 8 images | Checked before upload and before adding URL |
| Image validation error state | `imageValidationError` state displayed as alert |

| Export | Behavior |
|--------|----------|
| `MAX_PRODUCT_IMAGE_SIZE` | `5 * 1024 * 1024` (5 MB) |
| `MAX_PRODUCT_IMAGES` | `8` |
| `imageTypes` | `.jpg`, `.jpeg`, `.png`, `.webp` with MIME + magic-byte signature checks |
| `validateProductImageBuffer` | Buffer type check → size limit → extension allowlist → MIME match → magic-byte signature |
| `createProductImageUpload` | Multer disk storage; per-seller subdirectory `seller-{sellerId}`; UUID filenames |
| `parseSellerProductImageUrl` | Validates `/api/product-images/{sellerId}/{filename}` format and safe filename |
| `resolveSellerProductImagePath` | Prevents path traversal; returns absolute local path or null |
| `productImageMimeType` | Returns MIME type from extension |

**Server-side helpers in `server.js`:**
- `validateSellerProductImagesExist` — verifies image URLs reference local files owned by the product
- `removeUnreferencedSellerProductImages` — deletes orphaned local files not referenced by any `product_images` row
- `cleanupUploadedProductFiles` — removes temp files on validation/upload failure

### 3.1 Image Upload Route
**`POST /api/seller/products/:id/images`**
- Middleware: `requireSeller` (session cookie → `users.role = 'seller'`, `sellers.status = 'approved'`)
- Ownership check: verifies `products.seller_id = request.seller.sellerId`
- Multer: disk storage, 5 MB per file, max 8 files
- Validation: `validateProductImageBuffer()` checks file signature, extension/MIME match, size
- DB: inserts into `product_images(product_id, image_url, is_primary)`; first image becomes primary if none exist
- Limit check: existing + new images ≤ 8
- Response: `{ imageUrls: [...], uploadedImageUrls: [...] }`

### 3.2 Image Serving Route
**`GET /api/product-images/:sellerId/:filename`**
- Production disabled (`process.env.NODE_ENV === 'production'` returns 404)
- Path traversal protection via `resolveSellerProductImagePath()`
- Authorization: image must belong to a product owned by the seller; non-approved product images require an active approved seller session
- Content-Type set from file extension; Cache-Control distinguishes public vs private images

### 3.3 Product Create / Update / Delete
**`POST /api/seller/products`** — Creates product, then image URLs stored via `writeProduct()`
**`PATCH /api/seller/products/:id`** — Replaces product images; removed image URLs passed to `removeUnreferencedSellerProductImages()` for local file cleanup
**`DELETE /api/seller/products/:id`** — Soft deactivates product (`status = 'inactive'`); images retained in DB and on disk

| File | Purpose |
|------|---------|
| `server/productImageStorage.js` | Local disk storage engine, file validation, URL parsing, path resolution |
| `server/productImageStorage.test.js` | Unit tests for validation, URL parsing, path traversal prevention |
| `server.js` | Express routes, middleware, MySQL connection, image upload/update/delete handlers |
| `src/pages/SellerPanelPage.jsx` | React Seller Panel: image upload form, progress, preview, primary/reorder, remove |
| `src/pages/ProductPage.jsx` | Storefront product image display (background + img tag) |
| `supabase_schema.sql` | Supabase schema script (includes `product_images` table) |
| `.env` | Environment variables (MySQL + Supabase URL/publishable key) |