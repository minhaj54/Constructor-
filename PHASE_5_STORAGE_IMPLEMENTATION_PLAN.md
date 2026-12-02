# Phase 5 Storage Implementation Plan

**Project:** Construction Marketplace  
**Date:** November 17, 2026  
**Status:** Draft — awaiting approval before deployment

## 1. Prerequisites (Must Complete Before Implementation)

### 1.1 Add `SUPABASE_SERVICE_ROLE_KEY` to `.env`
- Location: `c:\Users\saqui\OneDrive\Desktop\constructor\.env`
- Add line: `SUPABASE_SERVICE_ROLE_KEY=<secret-key-from-supabase-dashboard>`
- Critical: Never commit this to version control; `.env` is already gitignored
- Critical: Frontend code must never reference this key

### 1.2 Create Supabase Storage Bucket
- Bucket name: `product-images`
- Access: Public for reading (no authentication required)
- Upload permissions: Service-role key only (no anonymous/public uploads)
- Create via Supabase Dashboard → Storage → New bucket
- Set Public toggle to Yes so product images are displayable in storefront

### 1.3 Verify MySQL `product_images` Table
- Table must exist in `construction_marketplace` database
- Schema matches `supabase_schema.sql` (or equivalent MySQL CREATE TABLE)
## 2. Backend Changes (`server/`)
### 2.2 Create New Storage Upload Middleware
### 2.3 Modify Image Upload Route (`server.js` `POST /api/seller/products/:id/images`)
### 2.4 Modify Image Delete Route (`server.js` `PATCH /api/seller/products/:id`)
### 2.5 Add Image Primary Selection
### 2.6 Update Image Serving Route
## 3. Frontend Changes (`src/`)
## 4. Migration: Existing Local Images → Supabase Storage
## 5. Testing Plan
## 6. Rollback Plan
## 7. Deployment Checklist

- [ ] `SUPABASE_SERVICE_ROLE_KEY` added to `.env` (kept secret)
- [ ] `product-images` bucket created in Supabase Dashboard, Public = On
- [ ] Backend code updated: `uploadToSupabase()` integrated into upload route
- [ ] Frontend code reviewed: upload success handler unchanged, display unchanged
- [ ] Migration script tested in `--dry-run` mode on staging data
- [ ] Existing local images migration plan documented and approved
- [ ] All existing backend tests pass: `node --test server/productImageStorage.test.js`
- [ ] Frontend build passes: `npm run build`
- [ ] No secret keys exposed in source code or this document
- [ ] Rollback procedure documented and tested
---

| Failure Point | Rollback Action |
|---------------|----------------|
| Upload fails mid-batch | Abort transaction; clean up partial Supabase uploads via `supabaseAdmin.storage.remove()`; keep local files intact |
| DB update fails after Supabase upload | Revert Supabase upload via `supabaseAdmin.storage.remove()`; keep local files; log error |
| Primary image selection incorrect | Reset `is_primary` flags in MySQL; re-run upload order |
| Service-role key missing | Migration halts; revert `.env` to previous state; use local storage until key is provisioned |

### 5.1 Unit Tests (Existing — Do Not Modify Unless Approved)
- `server/productImageStorage.test.js` — validation, URL parsing, path traversal
- Run: `node --test server/productImageStorage.test.js`

### 5.2 Integration Tests (New — Approval Required)
| Test Case | Description |
|-----------|-------------|
| Valid image upload | Upload JPG/PNG/WebP ≤ 5 MB, ≤ 8 images, seller authenticated → Supabase URL returned, DB row inserted |
| Invalid file rejection | Non-image file, wrong extension, magic-byte mismatch → `400 ProductImageUploadError` |
| File size validation | File > 5 MB → `413` error |
| Eight-image limit | ≥ 9 files selected → `400` error with message |
| Seller ownership | Unauthenticated user → `401`; wrong seller ID → `404`; product not owned by seller → `404` |
| Primary image selection | First upload becomes primary; subsequent images have `is_primary = FALSE` |
| Image deletion | Remove image from product → Supabase Storage `remove()` called → DB `product_images` row deleted → local file cleaned up |
| Public image retrieval | Storefront accesses product image via Supabase public URL; image displays correctly |

### 5.3 End-to-End Test Scenario
1. Seller logs in via `POST /api/auth/login` (or existing session)
2. Navigate to Add Product → add 3 images via file browse
3. Verify upload progress indicator
4. Upload completes; 3 new URLs appear in product gallery
5. Verify primary image is first; can reorder via drag concept
6. Remove one image; verify it's removed from gallery + DB + Supabase Storage
7. View product on storefront (`/product/{id}`); images display correctly

### 4.1 Discovery Phase
- Query MySQL: `SELECT id, image_url FROM product_images WHERE image_url LIKE '/api/product-images/%'`
- For each local URL, extract `sellerId` and `filename` via `parseSellerProductImageUrl()`
- Construct local file path: `.local-storage/product-images/seller-{sellerId}/{filename}`
- Check if file exists on disk

### 4.2 Migration Script (`scripts/migrate-images-to-supabase.js`)
- **Option `--dry-run`:** Count images to migrate, validate local files exist, print summary without uploading
- **Live mode:** For each image:
  1. Read local file buffer
  2. Upload to Supabase Storage: `supabaseAdmin.storage.from('product-images').upload(path, buffer)`
  3. Get public URL
  4. Update MySQL `product_images` table: `image_url = new_public_url`
  5. Optionally delete local file: `fs.unlink(localPath)` (ask user confirmation)
- **Output:** Per-table row count comparison summary (MySQL before/after — should be equal since we're just updating URLs)

### 4.3 Manual Migration (If Script Not Approved)
- Admin manually downloads each local image
- Manually uploads via Supabase Dashboard or API
- Manually updates DB `image_url` field
- Optionally deletes local files

### 3.1 Update Image Upload Handler (`SellerPanelPage.jsx`)
- **Current:** `XMLHttpRequest` POST to `/api/seller/products/{id}/images` with `FormData`
- **New:** Same API endpoint; update success handler works with Supabase URLs (already return public URLs)

### 3.2 Update Image Display (`ProductPage.jsx`)
- **Current:** `{product.image && <img src={product.image} alt={product.title} />}`
- **New:** Same — Supabase public URLs work as `src` for `<img>` tags; no change needed

### 3.3 Update Image Remove Handler
- **Current:** `removeProductImage(index)` filters array + `revokeImagePreview()`
- **New:** Same; additionally call new API endpoint to delete from Supabase Storage if required

### 3.4 Add Progress Indication (Optional)
- **Current:** XHR `upload.progress` → `setImageUploadProgress()`
- **New:** Same; could wrap Supabase `upload` progress events for more detailed reporting
- **Current:** Express `sendFile()` local path + authorization check
- **New flow (preferred):** Return Supabase Storage public URL from DB `image_url` column
- **Fallback:** Continue serving local files via `GET /api/product-images/{sellerId}/{filename}` in development/`process.env.NODE_ENV !== 'production'`
- **Cache headers:** Keep existing Cache-Control settings
- **New endpoint** or extend `PATCH /api/seller/products/:id`
- Allow setting `is_primary` on a specific image URL
- Update `product_images.is_primary` in MySQL
- No frontend changes needed if primary is determined by DB `is_primary` flag + ORDER BY in queries
- **Current flow:** `removeUnreferencedSellerProductImages()` → `fs.unlink()`
- **New flow:** Delete record from `product_images` table → `supabaseAdmin.storage.remove([paths])` → `fs.unlink()` local cleanup (best-effort)
- **Current flow:** Multer disk → `validateProductImageBuffer()` → local file → DB URL insertion
- **New flow:** Multer disk → `validateProductImageBuffer()` → **uploadToSupabase()** → DB URL insertion
- Keep backward compatibility: local files still served via `GET /api/product-images/{sellerId}/{filename}` in non-production
**New file:** `server/uploadToSupabase.js` (or add to `productImageStorage.js`)

**Function:** `uploadProductToSupabase(sellerId, productId, files)`
- Input: `sellerId` (int), `productId` (int), `files` (Express multer `req.files`)
- Process:
  1. For each file, read buffer via `fs.readFile(file.path)`
  2. Generate unique path: `product-images/{sellerId}/{productId}/{uuid}{ext}`
  3. Upload buffer to Supabase Storage: `supabaseAdmin.storage.from('product-images').upload(path, buffer)`
  4. Get public URL: `supabaseAdmin.storage.from('product-images').getPublicUrl(path)`
  5. Insert metadata into MySQL `product_images`:
     ```sql
     INSERT INTO product_images (product_id, image_url, is_primary)
     VALUES (?, ?, ?)
     ```
  5. If first image: set `is_primary = TRUE`
  6. Return: `{ imageUrls: [...], storedPaths: [...] }`

**Error handling:**
- Catch `ProductImageUploadError` from local validation
- Catch Supabase upload errors (network, quota, etc.)
- On failure: clean up partially uploaded files via `supabaseAdmin.storage.remove()`

### 2.1 Update `server/supabase.js`
- **Current:** Uses `SUPABASE_URL || VITE_SUPABASE_URL` with `SUPABASE_SERVICE_ROLE_KEY || VITE_SUPABASE_ANON_KEY`
- **Change:** Force use of service-role key only for admin operations
- **Pattern:**
```js
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabaseUrl = process.env.SUPABASE_URL;  // from dashboard
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;  // admin only

export const supabaseAdmin = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
  realtime: { enabled: false },  // disable for server-only usage
});
```
- Keep existing `supabase` client (publishable key) for any future frontend auth needs
- Existing data should be preserved; no rows should be deleted

### 1.4 Confirm Existing Image Migration Path
- Identify all existing product image URLs in MySQL `product_images` table
- Determine which reference local files vs. external URLs (unsplash.com)
- Plan: external URLs stay as-is; local files will be re-uploaded to Supabase Storage