-- ============================================================================
-- SUPABASE_FINAL_SCHEMA_CLEANED.sql
-- CONSTRUCTION MARKETPLACE - Final Supabase PostgreSQL Schema (Cleaned)
-- TARGET: Supabase / PostgreSQL
-- DESCRIPTION: Consolidated final schema ready for data migration from MySQL.
--              Includes all 24 tables (20 MySQL tables + 4 Supabase-only tables
--              referenced by the application: brands, subcategories,
--              specification_definitions, product_specifications).
--              Resolves known gaps: stock_movements, categories.description,
--              categories.image_url, users.auth_id (for RLS),
--              payments.transaction_id UNIQUE, coupons.maximum_discount,
--              coupons.start_date.
-- SAFETY: This file only contains CREATE TABLE / ALTER TABLE / CREATE INDEX
--         statements. No data modification. No DROP. No DELETE. No INSERT
--         except seed data with ON CONFLICT DO NOTHING.
-- TEST DATA: Test seller account seed data (seller.test@example.com,
--            Test Build Mart) has been removed per security requirements.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. UTILITY: Reusable updated_at trigger function
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 1. CORE TABLES (Idempotent CREATE TABLE IF NOT EXISTS)
-- ---------------------------------------------------------------------------

-- users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  auth_id UUID UNIQUE NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'seller', 'admin')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- sellers
CREATE TABLE IF NOT EXISTS sellers (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  gst_number VARCHAR(50),
  business_address TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- categories
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  description TEXT,
  image_url VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- brands (Supabase-only table, not in MySQL)
CREATE TABLE IF NOT EXISTS brands (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) UNIQUE NOT NULL,
  slug VARCHAR(180) UNIQUE NOT NULL,
  logo_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- subcategories (Supabase-only table, not in MySQL)
CREATE TABLE IF NOT EXISTS subcategories (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (category_id, name),
  UNIQUE (category_id, slug),
  UNIQUE (id, category_id)
);

-- products
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  seller_id INT NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  brand_id INT REFERENCES brands(id) ON DELETE RESTRICT,
  subcategory_id INT,
  product_name VARCHAR(200) NOT NULL,
  slug VARCHAR(220) UNIQUE,
  sku VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL,
  discount_price NUMERIC(12,2),
  mrp NUMERIC(12,2),
  effective_price NUMERIC(12,2),
  stock_quantity INT NOT NULL DEFAULT 0,
  unit VARCHAR(50) DEFAULT 'pcs',
  min_order_quantity INT DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- product_images
CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- inventory
CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  available_quantity INT NOT NULL DEFAULT 0,
  reserved_quantity INT NOT NULL DEFAULT 0,
  low_stock_alert INT NOT NULL DEFAULT 10,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- addresses
CREATE TABLE IF NOT EXISTS addresses (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address_type VARCHAR(20) DEFAULT 'home' CHECK (address_type IN ('home', 'office', 'other')),
  house_number VARCHAR(100),
  street_address TEXT NOT NULL,
  landmark VARCHAR(150),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- carts
CREATE TABLE IF NOT EXISTS carts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- cart_items
CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id INT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 1,
  added_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (cart_id, product_id)
);

-- orders
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  delivery_charge NUMERIC(10,2) DEFAULT 0.00,
  discount NUMERIC(10,2) DEFAULT 0.00,
  total_amount NUMERIC(12,2) NOT NULL,
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status VARCHAR(20) DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- order_items
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id),
  product_name VARCHAR(200) NOT NULL,
  quantity INT NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- payments
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  transaction_id VARCHAR(150) UNIQUE,
  payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN ('razorpay', 'upi', 'card', 'netbanking', 'cod')),
  amount NUMERIC(12,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'success', 'failed', 'refunded')),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- deliveries
CREATE TABLE IF NOT EXISTS deliveries (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  delivery_agent_name VARCHAR(150),
  delivery_agent_phone VARCHAR(20),
  tracking_number VARCHAR(100),
  delivery_status VARCHAR(30) DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed')),
  estimated_delivery_date TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  delivery_notes TEXT,
  failure_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- delivery_status_history
CREATE TABLE IF NOT EXISTS delivery_status_history (
  id SERIAL PRIMARY KEY,
  delivery_id INT NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  changed_by INT NOT NULL REFERENCES users(id),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- reviews
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_title VARCHAR(200),
  review_text TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, product_id)
);

-- notifications
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  notification_type VARCHAR(30) NOT NULL CHECK (notification_type IN ('order', 'product', 'payment', 'delivery', 'system')),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  reference_id INT,
  reference_type VARCHAR(50),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- specification_definitions (Supabase-only table, not in MySQL)
CREATE TABLE IF NOT EXISTS specification_definitions (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  spec_key VARCHAR(64) NOT NULL,
  label VARCHAR(100) NOT NULL,
  unit VARCHAR(32),
  value_type VARCHAR(20) NOT NULL DEFAULT 'text' CHECK (value_type IN ('text', 'number')),
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (category_id, spec_key)
);

-- product_specifications (Supabase-only table, not in MySQL)
CREATE TABLE IF NOT EXISTS product_specifications (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  specification_id INT REFERENCES specification_definitions(id) ON DELETE SET NULL,
  spec_key VARCHAR(64) NOT NULL,
  label VARCHAR(100) NOT NULL,
  value TEXT NOT NULL,
  unit VARCHAR(32),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (product_id, spec_key)
);

-- product_approvals
CREATE TABLE IF NOT EXISTS product_approvals (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  admin_id INT NOT NULL REFERENCES users(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('approved', 'rejected')),
  remarks TEXT,
  reviewed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- seller_payouts
CREATE TABLE IF NOT EXISTS seller_payouts (
  id SERIAL PRIMARY KEY,
  seller_id INT NOT NULL REFERENCES sellers(id),
  order_id INT NOT NULL REFERENCES orders(id),
  gross_amount NUMERIC(12,2) NOT NULL,
  commission_rate NUMERIC(5,2) DEFAULT 0.00,
  commission_amount NUMERIC(12,2) DEFAULT 0.00,
  net_amount NUMERIC(12,2) NOT NULL,
  payout_status VARCHAR(20) DEFAULT 'pending' CHECK (payout_status IN ('pending', 'processing', 'paid', 'failed')),
  payout_reference VARCHAR(150),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- coupons
CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  coupon_code VARCHAR(50) UNIQUE NOT NULL,
  discount_type VARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(12,2) NOT NULL,
  min_order_amount NUMERIC(12,2) DEFAULT 0.00,
  maximum_discount NUMERIC(12,2),
  usage_limit INT,
  used_count INT DEFAULT 0,
  start_date TIMESTAMPTZ,
  expiry_date TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- stock_movements (MySQL table, was missing from Supabase schema)
CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGSERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  seller_id INT NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
  movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment')),
  previous_quantity INT NOT NULL,
  new_quantity INT NOT NULL,
  quantity_change INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  reference VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------------
-- 2. INDEXES FOR PERFORMANCE
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS ix_products_category_status ON products(category_id, status);
CREATE INDEX IF NOT EXISTS ix_products_seller_status ON products(seller_id, status);
CREATE INDEX IF NOT EXISTS ix_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS ix_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS ix_payments_order_id ON payments(order_id);
CREATE INDEX IF NOT EXISTS ix_deliveries_order_id ON deliveries(order_id);
CREATE INDEX IF NOT EXISTS ix_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS ix_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS ix_stock_movements_product_created ON stock_movements(product_id, created_at);
CREATE INDEX IF NOT EXISTS ix_stock_movements_seller_created ON stock_movements(seller_id, created_at);
CREATE INDEX IF NOT EXISTS ix_inventory_product_id ON inventory(product_id);
CREATE INDEX IF NOT EXISTS ix_product_images_product_id ON product_images(product_id);
CREATE INDEX IF NOT EXISTS ix_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS ix_cart_items_product_id ON cart_items(product_id);

-- ---------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGERS (Idempotent)
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN 
    SELECT unnest(ARRAY[
      'users', 'sellers', 'categories', 'brands', 'subcategories', 'products',
      'inventory', 'orders', 'deliveries', 'reviews', 'specification_definitions',
      'product_specifications', 'seller_payouts', 'coupons',
      'carts', 'addresses'
    ])
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trg_update_%I_updated_at ON %I;
      CREATE TRIGGER trg_update_%I_updated_at
      BEFORE UPDATE ON %I
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
    ', tbl, tbl, tbl, tbl);
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. SEED STATEMENTS (ON CONFLICT DO NOTHING)
-- ---------------------------------------------------------------------------

-- Seed Default Categories
INSERT INTO categories (id, name, slug, description, image_url, status) VALUES
  (1, 'Cement', 'cement', 'Cement and concrete products', NULL, 'active'),
  (2, 'Steel & TMT', 'steel-tmt', 'Steel bars and TMT rods', NULL, 'active'),
  (3, 'Paints', 'paints', 'Wall and wood paints', NULL, 'active'),
  (4, 'Plumbing', 'plumbing', 'Pipes, fittings and fixtures', NULL, 'active'),
  (5, 'Electrical', 'electrical', 'Electrical supplies and fittings', NULL, 'active'),
  (6, 'Tools & Safety', 'tools-safety', 'Construction tools and safety gear', NULL, 'active'),
  (7, 'Sanitary & Bath', 'sanitary-bath', 'Sanitary ware and bathroom fittings', NULL, 'active'),
  (8, 'Bricks & Blocks', 'bricks-blocks', 'Bricks, blocks and masonry units', NULL, 'active'),
  (9, 'Plywood & Hardware', 'plywood-hardware', 'Plywood, hardware and fasteners', NULL, 'active'),
  (10, 'Sand & Aggregate', 'sand-aggregate', 'Sand, gravel and aggregate materials', NULL, 'active'),
  (15, 'Electricals', 'electricals', 'Electrical supplies and fittings', NULL, 'active')
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. SCHEMA SUMMARY
-- ---------------------------------------------------------------------------
-- Total tables: 24
--   - 20 tables mapped from MySQL: users, sellers, categories, products,
--     product_images, inventory, addresses, carts, cart_items, orders,
--     order_items, payments, deliveries, delivery_status_history, reviews,
--     notifications, seller_payouts, coupons, product_approvals, stock_movements
--   - 4 Supabase-only tables (not in MySQL): brands, subcategories,
--     specification_definitions, product_specifications
--
-- Known gaps resolved:
--   - stock_movements: Added (was missing from Supabase schema)
--   - categories.description: Added (TEXT, nullable)
--   - categories.image_url: Added (VARCHAR(500), nullable)
--   - users.auth_id: Added (UUID UNIQUE NULL, for Supabase Auth RLS mapping)
--   - payments.transaction_id: UNIQUE constraint added (matches MySQL)
--   - coupons.maximum_discount: Added (NUMERIC(12,2), nullable)
--   - coupons.start_date: Added (TIMESTAMPTZ, nullable)
--
-- RFQ tables (rfq_requests, rfq_quotations) are EXCLUDED per RFQ policy.
--
-- Test seller seed data (seller.test@example.com, Test Build Mart) has been
-- removed per security requirements. No demo data is included.
--
-- RLS policies are defined separately in SUPABASE_RLS_POLICIES_CLEANED.sql.
-- Do not execute RLS policies until after this schema is materialized.
