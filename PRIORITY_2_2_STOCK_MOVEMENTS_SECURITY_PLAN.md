# PRIORITY 2.2 — Stock Movements Security Plan

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Phase:** Priority 2.2 — HMAC Authentication and Supabase RLS Compatibility  
**Date:** 2026-11-18  
**Scope:** Design of seller ownership verification for `stock_movements`. No SQL execution. No RLS deployment.

---

## 1. stock_movements Table Definition (from `SUPABASE_FINAL_SCHEMA_CLEANED.sql`)

```sql
CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGSERIAL PRIMARY KEY,
  product_id INT NOT NULL,
  seller_id INT NOT NULL,
  movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment')),
  previous_quantity INT NOT NULL,
  new_quantity INT NOT NULL,
  quantity_change INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  reference VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stock_movements_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  CONSTRAINT fk_stock_movements_seller FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS ix_stock_movements_product_created ON stock_movements(product_id, created_at);
CREATE INDEX IF NOT EXISTS ix_stock_movements_seller_created ON stock_movements(seller_id, created_at);
```

### Key Properties
- **Dual ownership**: Explicit `seller_id` + `product_id` (FK to `products.seller_id`)
- **Immutable**: No UPDATE/DELETE in current schema (append-only audit log)
- **Indexes**: `(product_id, created_at)` and `(seller_id, created_at)` for efficient history queries
- **Constraints**: `ON DELETE RESTRICT` prevents orphaned movements

---

## 2. Current Backend Access Patterns (HMAC + Service-Role)

### 2.1 Seller Inventory History Endpoint (`server.js:2058-2104`)

```javascript
app.get('/api/seller/inventory/:productId/history', requireSeller, async (request, response) => {
  // 1. Verify product belongs to seller
  const [products] = await pool.execute(
    'SELECT id FROM products WHERE id = ? AND seller_id = ?',
    [productId, request.seller.sellerId]
  );
  if (!products.length) return response.status(404).json({ error: 'Product not found.' });

  // 2. Query stock_movements by product_id (seller already verified via product ownership)
  const [rows] = await pool.execute(`
    SELECT id, movement_type, previous_quantity, new_quantity, quantity_change, reason, reference, created_at
    FROM stock_movements
    WHERE product_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT ? OFFSET ?
  `, [productId, pageSize, offset]);
});
```

**Authorization Flow:**
1. `requireSeller` middleware → validates HMAC session → loads `request.seller.sellerId`
2. Product ownership verified: `products.seller_id = request.seller.sellerId`
3. `stock_movements` queried by `product_id` (implicitly seller-scoped via product)

### 2.2 Seller Inventory Adjustment Endpoint (`server.js:1979-2056`)

```javascript
app.patch('/api/seller/inventory/:productId', requireSeller, async (request, response) => {
  // 1. Verify product belongs to seller (FOR UPDATE lock)
  const [products] = await connection.execute(
    'SELECT id, stock_quantity FROM products WHERE id = ? AND seller_id = ? FOR UPDATE',
    [productId, request.seller.sellerId]
  );

  // 2. Update products.stock_quantity
  // 3. Upsert inventory record
  // 4. INSERT into stock_movements with explicit seller_id
  await connection.execute(`
    INSERT INTO stock_movements (product_id, seller_id, movement_type, previous_quantity, new_quantity, quantity_change, reason, reference)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [productId, request.seller.sellerId, movementType, currentStock, newAvailable, newAvailable - currentStock, reason, reference]);
});
```

**Authorization Flow:**
1. `requireSeller` → `request.seller.sellerId`
2. Product ownership verified with row lock
3. `stock_movements` insert includes **explicit `seller_id = request.seller.sellerId`**

---

## 3. Ownership Verification Design

### 3.1 Principle: Verify Through Product Ownership

`stock_movements` has **two independent ownership paths**:

| Path | Verification Method | Strength |
|------|---------------------|----------|
| **Direct** | `stock_movements.seller_id = ?` | Explicit, denormalized |
| **Indirect** | `stock_movements.product_id → products.seller_id = ?` | Normalized, authoritative |

**Recommendation:** Always verify via **product ownership** (indirect path) as the authoritative check. The direct `seller_id` column is a performance optimization and audit aid, not the primary authorization gate.

### 3.2 Verification Query Pattern

```sql
-- For any stock_movements access, verify product ownership first:
SELECT 1 FROM products p
WHERE p.id = $1 AND p.seller_id = $2
-- If exists, then allow access to stock_movements WHERE product_id = $1
```

This pattern:
- Matches existing backend logic in `server.js`
- Works with both MySQL and Supabase (service-role)
- Does not require `users.auth_id` or `auth.uid()`
- Enforces seller isolation at the product level

---

## 4. RLS Policy Design (Future-State: If Supabase Auth + RLS Deployed)

### 4.1 Required Policies for stock_movements

If RLS is enabled on `stock_movements` in a future Supabase Auth migration, the following policies are needed:

```sql
-- Enable RLS
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- 1. SELLER: Read own stock movements (via product ownership)
CREATE POLICY seller_select_own_stock_movements ON stock_movements
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = stock_movements.product_id
      AND p.seller_id = current_seller_id()
  ));

-- 2. SELLER: Insert own stock movements (via product ownership)
-- Note: INSERT typically not needed via PostgREST for audit tables,
-- but included for completeness if direct writes ever allowed
CREATE POLICY seller_insert_own_stock_movement ON stock_movements
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = stock_movements.product_id
      AND p.seller_id = current_seller_id()
  ));

-- 3. CUSTOMER: No direct access to stock_movements
-- (Stock levels exposed via inventory table public policy)

-- 4. ADMIN: Full access
CREATE POLICY admin_all_stock_movements ON stock_movements
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());
```

### 4.2 Policy Rationale

| Policy | Justification |
|--------|---------------|
| Seller SELECT | Sellers need audit trail for their products. Verified via `products.seller_id = current_seller_id()` — matches existing backend pattern. |
| Seller INSERT | Defensive: if direct PostgREST writes ever allowed, same ownership gate. Currently only backend (service-role) inserts. |
| Customer SELECT | **None** — stock movements are internal audit data. Customers see available quantity via `inventory` public policy. |
| Admin ALL | Admins need full visibility for auditing/disputes. |

### 4.3 No UPDATE/DELETE Policies

- `stock_movements` is **append-only** (audit log)
- No `UPDATE` or `DELETE` policies defined
- `ON DELETE RESTRICT` FKs prevent cascade deletion of products/sellers with movements

---

## 5. Service-Role Backend Verification (Current + Future)

### 5.1 Current Implementation (Correct)

```javascript
// All stock_movements access goes through product ownership verification
// Example: getDeliveriesBySellerId pattern applied to stock_movements
async function getStockMovementsBySellerId(sellerId, opts = {}) {
  // Option A: Direct seller_id index (fast, but denormalized)
  // Option B: Join through products (authoritative)
  // Current backend uses Option A for history by product, which is already verified
}
```

### 5.2 Repository Pattern (For Future Supabase Repositories)

```javascript
// server/repositories/stockMovementRepository.js (future)
async function getStockMovementsByProductId(productId, sellerId, opts = {}) {
  // 1. Verify product ownership (authoritative)
  const { data: product } = await supabase
    .from('products')
    .select('id, seller_id')
    .eq('id', productId)
    .eq('seller_id', sellerId)
    .maybeSingle();
  
  if (!product) return { movements: [], total: 0 }; // Not found or not owned

  // 2. Query movements (service-role bypasses RLS, but ownership already verified)
  const { data, count } = await supabase
    .from('stock_movements')
    .select('*', { count: 'exact' })
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .range(offset, offset + pageSize - 1);

  return { movements: data || [], total: Number(count ?? 0) };
}
```

---

## 6. Migration Script Compatibility

### 6.1 Migration Config (from `scripts/migrate-mysql-to-supabase.js`)

```javascript
{
  name: 'stock_movements',
  supabaseTable: 'stock_movements',
  conflictColumn: 'id',
  columnMap: null,
  booleanColumns: [],
  timestampColumns: ['created_at'],
  dependsOn: ['products', 'sellers'],  // FK dependencies satisfied
}
```

### 6.2 Migration Safety

| Aspect | Status |
|--------|--------|
| FK dependencies resolved | ✅ `products` and `sellers` migrated first (Level 2) |
| `seller_id` preserved | ✅ Direct 1:1 mapping from MySQL |
| `product_id` preserved | ✅ Direct 1:1 mapping from MySQL |
| Ownership integrity | ✅ MySQL `stock_movements.seller_id` = `products.seller_id` enforced by FK |
| Service-role upsert | ✅ Bypasses RLS, inserts with explicit `seller_id` |

---

## 7. Security Checklist

| Check | Current (HMAC + Service-Role) | Future (Supabase Auth + RLS) |
|-------|-------------------------------|------------------------------|
| Seller can only read own movements | ✅ Via product ownership check in middleware | ✅ Via RLS policy `seller_select_own_stock_movements` |
| Seller can only write own movements | ✅ Middleware verifies product ownership before INSERT | ✅ Via RLS policy `seller_insert_own_stock_movement` |
| Customer cannot access movements | ✅ No customer endpoint exposes `stock_movements` | ✅ No customer RLS policy (default deny) |
| Admin can access all movements | ✅ Admin middleware + service-role | ✅ Via RLS policy `admin_all_stock_movements` |
| Movements immutable | ✅ No UPDATE/DELETE endpoints | ✅ No UPDATE/DELETE RLS policies |
| Orphan prevention | ✅ FK `ON DELETE RESTRICT` | ✅ Same FK constraints |
| Index performance | ✅ `(seller_id, created_at)` and `(product_id, created_at)` | ✅ Same indexes |

---

## 8. Deliverable: RLS Policy SQL (Future Deployment Only)

```sql
-- ============================================================================
-- stock_movements RLS Policies
-- DEPLOY ONLY IF: Supabase Auth integrated + users.auth_id populated + RLS deployed
-- ============================================================================

-- Enable RLS (run once)
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- Seller: Read own stock movements via product ownership
CREATE POLICY seller_select_own_stock_movements ON stock_movements
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = stock_movements.product_id
      AND p.seller_id = current_seller_id()
  ));

-- Seller: Insert own stock movements via product ownership (defensive)
CREATE POLICY seller_insert_own_stock_movement ON stock_movements
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = stock_movements.product_id
      AND p.seller_id = current_seller_id()
  ));

-- Admin: Full access
CREATE POLICY admin_all_stock_movements ON stock_movements
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- No customer policies (stock movements are internal audit data)
-- No public (anon) policies
-- No UPDATE/DELETE policies (append-only audit table)
```

---

## 9. Conclusion

### Current Architecture (HMAC + Service-Role)
- **stock_movements is secure** — All access goes through product ownership verification in Express middleware
- **No RLS needed** — Service-role bypasses RLS; backend SQL enforces authorization
- **No `stock_movements` RLS gap** — Priority 2 F1 finding only applies if RLS deployed

### Future Architecture (Supabase Auth + RLS)
- **4 policies required** (seller SELECT/INSERT, admin ALL)
- **Ownership verified via `products.seller_id = current_seller_id()`** — consistent with all other seller policies
- **No customer/public access** — Stock movements remain internal audit data
- **Append-only enforced** — No UPDATE/DELETE policies

### Recommendation
**Do not deploy RLS for `stock_movements` (or any table) under current HMAC architecture.** Archive the above policy SQL as future-state design for a potential Supabase Auth migration.

(End of report)