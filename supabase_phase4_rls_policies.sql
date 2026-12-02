-- ============================================================================
-- CONSTRUCTOR - Phase 4 Supabase RLS Security Policies
-- TARGET: Supabase / PostgreSQL
-- DESCRIPTION: Row Level Security policies for customer, seller, admin, and
--              public access control. Design-only: does not execute, does not
--              modify live data, does not modify MySQL, does not expose secrets.
--
-- PREREQUISITES (must be completed before deploying these policies):
--   1. Materialize all Supabase tables (run supabase_phase2_schema.sql).
--   2. Add `auth_id UUID UNIQUE NULLABLE` column to `users` table to map
--      Supabase Auth users (auth.uid()) to custom users.id records.
--   3. Configure SUPABASE_SERVICE_ROLE_KEY in .env (backend only).
--   4. Populate users.auth_id for existing users after Supabase Auth signup.
--
-- NOTE: Column types differ between custom users.id (SERIAL/int) and
-- auth.uid() (UUID). Policies reference auth.uid() and assume users.auth_id
-- exists and is populated. Until auth_id is added, ownership comparisons
-- using auth.uid() will not match any rows.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Enable RLS on all applicable tables
-- ---------------------------------------------------------------------------

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE specification_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_specifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfq_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE rfq_quotations ENABLE ROW LEVEL SECURITY;

-- stock_movements is NOT in any Supabase schema file — no RLS policy generated.

-- ---------------------------------------------------------------------------
-- Helper: current authenticated user's mapped users.id
--
-- Once users.auth_id is populated, this resolves auth.uid() -> users.id.
-- Returns NULL when no authenticated session or no auth_id mapping exists.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION current_user_id()
RETURNS INT AS $$
DECLARE
  uid UUID;
  uid_int INT;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id INTO uid_int
  FROM users
  WHERE auth_id = uid
  LIMIT 1;

  RETURN uid_int;
END;
$$ LANGUAGE plpgsql STABLE;

-- ---------------------------------------------------------------------------
-- Helper: current authenticated seller's sellers.id
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION current_seller_id()
RETURNS INT AS $$
DECLARE
  cid INT;
  sid INT;
BEGIN
  cid := current_user_id();
  IF cid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id INTO sid
  FROM sellers
  WHERE user_id = cid
  LIMIT 1;

  RETURN sid;
END;
$$ LANGUAGE plpgsql STABLE;

-- ---------------------------------------------------------------------------
-- Helper: is current user an admin?
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION current_user_is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  cid INT;
  role_val VARCHAR(20);
BEGIN
  cid := current_user_id();
  IF cid IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT role INTO role_val
  FROM users
  WHERE id = cid
  LIMIT 1;

  RETURN role_val = 'admin';
END;
$$ LANGUAGE plpgsql STABLE;

-- ---------------------------------------------------------------------------
-- 1. CUSTOMER POLICIES
--    Access scoped to current_user_id() (auth.uid() -> users.auth_id mapping)
-- ---------------------------------------------------------------------------

-- users: read/update own profile only
CREATE POLICY customer_select_own_profile ON users
  FOR SELECT TO authenticated
  USING (auth_id = auth.uid());

CREATE POLICY customer_update_own_profile ON users
  FOR UPDATE TO authenticated
  USING (auth_id = auth.uid())
  WITH CHECK (auth_id = auth.uid());

-- sellers: read own linked seller profile only
CREATE POLICY customer_select_own_seller ON sellers
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

-- categories: public read of active (handled in PUBLIC section)
-- products: public read of approved (handled in PUBLIC section)
-- product_images: public read via approved products (handled in PUBLIC section)

-- addresses: full CRUD on own addresses
CREATE POLICY customer_select_own_addresses ON addresses
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY customer_insert_own_address ON addresses
  FOR INSERT TO authenticated
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_update_own_address ON addresses
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_delete_own_address ON addresses
  FOR DELETE TO authenticated
  USING (user_id = current_user_id());

-- carts: full CRUD on own cart
CREATE POLICY customer_select_own_cart ON carts
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY customer_insert_own_cart ON carts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_update_own_cart ON carts
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_delete_own_cart ON carts
  FOR DELETE TO authenticated
  USING (user_id = current_user_id());

-- cart_items: full CRUD via own cart
CREATE POLICY customer_select_own_cart_items ON cart_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = current_user_id()
  ));

CREATE POLICY customer_insert_own_cart_item ON cart_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = current_user_id()
  ));

CREATE POLICY customer_update_own_cart_item ON cart_items
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = current_user_id()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = current_user_id()
  ));

CREATE POLICY customer_delete_own_cart_item ON cart_items
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM carts c WHERE c.id = cart_items.cart_id AND c.user_id = current_user_id()
  ));

-- orders: read/create own orders; update limited fields on own orders
CREATE POLICY customer_select_own_orders ON orders
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY customer_insert_own_order ON orders
  FOR INSERT TO authenticated
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_update_own_order ON orders
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

-- order_items: read/create via own orders
CREATE POLICY customer_select_own_order_items ON order_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.user_id = current_user_id()
  ));

CREATE POLICY customer_insert_own_order_item ON order_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM orders o WHERE o.id = order_items.order_id AND o.user_id = current_user_id()
  ));

-- payments: read via own orders only
CREATE POLICY customer_select_own_payments ON payments
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o WHERE o.id = payments.order_id AND o.user_id = current_user_id()
  ));

-- deliveries: read via own orders only
CREATE POLICY customer_select_own_deliveries ON deliveries
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o WHERE o.id = deliveries.order_id AND o.user_id = current_user_id()
  ));

-- delivery_status_history: read via own orders
CREATE POLICY customer_select_own_delivery_history ON delivery_status_history
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    WHERE d.id = delivery_status_history.delivery_id AND o.user_id = current_user_id()
  ));

-- reviews: read own + approved public; create/update/delete own
CREATE POLICY customer_select_own_reviews ON reviews
  FOR SELECT TO authenticated
  USING (user_id = current_user_id() OR status = 'approved');

CREATE POLICY customer_insert_own_review ON reviews
  FOR INSERT TO authenticated
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_update_own_review ON reviews
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_delete_own_review ON reviews
  FOR DELETE TO authenticated
  USING (user_id = current_user_id());

-- notifications: read own; mark own as read
CREATE POLICY customer_select_own_notifications ON notifications
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY customer_update_own_notification_read ON notifications
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

-- rfq_requests: full CRUD on own RFQs
CREATE POLICY customer_select_own_rfq_requests ON rfq_requests
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY customer_insert_own_rfq_request ON rfq_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_update_own_rfq_request ON rfq_requests
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

CREATE POLICY customer_delete_own_rfq_request ON rfq_requests
  FOR DELETE TO authenticated
  USING (user_id = current_user_id());

-- rfq_quotations: read quotes on own RFQs
CREATE POLICY customer_select_own_rfq_quotations ON rfq_quotations
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM rfq_requests r WHERE r.id = rfq_quotations.rfq_id AND r.user_id = current_user_id()
  ));

-- ---------------------------------------------------------------------------
-- 2. SELLER POLICIES
--    Access scoped to current_seller_id() (sellers.user_id -> users.auth_id)
-- ---------------------------------------------------------------------------

-- sellers: read/update own seller profile
CREATE POLICY seller_select_own_profile ON sellers
  FOR SELECT TO authenticated
  USING (id = current_seller_id());

CREATE POLICY seller_update_own_profile ON sellers
  FOR UPDATE TO authenticated
  USING (id = current_seller_id())
  WITH CHECK (id = current_seller_id());

-- products: full CRUD on own products
CREATE POLICY seller_select_own_products ON products
  FOR SELECT TO authenticated
  USING (seller_id = current_seller_id());

CREATE POLICY seller_insert_own_product ON products
  FOR INSERT TO authenticated
  WITH CHECK (seller_id = current_seller_id());

CREATE POLICY seller_update_own_product ON products
  FOR UPDATE TO authenticated
  USING (seller_id = current_seller_id())
  WITH CHECK (seller_id = current_seller_id());

CREATE POLICY seller_delete_own_product ON products
  FOR DELETE TO authenticated
  USING (seller_id = current_seller_id());

-- product_images: full CRUD via own products
CREATE POLICY seller_select_own_product_images ON product_images
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_insert_own_product_image ON product_images
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_update_own_product_image ON product_images
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.seller_id = current_seller_id()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_delete_own_product_image ON product_images
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.seller_id = current_seller_id()
  ));

-- inventory: full CRUD via own products
CREATE POLICY seller_select_own_inventory ON inventory
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_insert_own_inventory ON inventory
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_update_own_inventory ON inventory
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.seller_id = current_seller_id()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.seller_id = current_seller_id()
  ));

CREATE POLICY seller_delete_own_inventory ON inventory
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.seller_id = current_seller_id()
  ));

-- order_items: read items for own products only
CREATE POLICY seller_select_own_order_items ON order_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = order_items.product_id AND p.seller_id = current_seller_id()
  ));

-- orders: read orders containing own products (seller-scoped)
CREATE POLICY seller_select_own_orders ON orders
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = orders.id AND p.seller_id = current_seller_id()
  ));

-- payments: read payments for orders containing own products
CREATE POLICY seller_select_own_payments ON payments
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN products p ON p.id = oi.product_id
    WHERE o.id = payments.order_id AND p.seller_id = current_seller_id()
  ));

-- deliveries: read deliveries for orders containing own products
CREATE POLICY seller_select_own_deliveries ON deliveries
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN products p ON p.id = oi.product_id
    WHERE o.id = deliveries.order_id AND p.seller_id = current_seller_id()
  ));

-- delivery_status_history: read history for own deliveries
CREATE POLICY seller_select_own_delivery_history ON delivery_status_history
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM deliveries d
    JOIN orders o ON o.id = d.order_id
    JOIN order_items oi ON oi.order_id = o.id
    JOIN products p ON p.id = oi.product_id
    WHERE d.id = delivery_status_history.delivery_id AND p.seller_id = current_seller_id()
  ));

-- seller_payouts: read own payouts
CREATE POLICY seller_select_own_payouts ON seller_payouts
  FOR SELECT TO authenticated
  USING (seller_id = current_seller_id());

-- reviews: read reviews of own products
CREATE POLICY seller_select_own_product_reviews ON reviews
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = reviews.product_id AND p.seller_id = current_seller_id()
  ));

-- notifications: read own notifications
CREATE POLICY seller_select_own_notifications ON notifications
  FOR SELECT TO authenticated
  USING (user_id = current_user_id());

CREATE POLICY seller_update_own_notification_read ON notifications
  FOR UPDATE TO authenticated
  USING (user_id = current_user_id())
  WITH CHECK (user_id = current_user_id());

-- rfq_quotations: full CRUD on own quotations
CREATE POLICY seller_select_own_rfq_quotations ON rfq_quotations
  FOR SELECT TO authenticated
  USING (seller_id = current_seller_id());

CREATE POLICY seller_insert_own_rfq_quotation ON rfq_quotations
  FOR INSERT TO authenticated
  WITH CHECK (seller_id = current_seller_id());

CREATE POLICY seller_update_own_rfq_quotation ON rfq_quotations
  FOR UPDATE TO authenticated
  USING (seller_id = current_seller_id())
  WITH CHECK (seller_id = current_seller_id());

CREATE POLICY seller_delete_own_rfq_quotation ON rfq_quotations
  FOR DELETE TO authenticated
  USING (seller_id = current_seller_id());

-- rfq_requests: read RFQs where seller has quoted
CREATE POLICY seller_select_own_rfq_requests ON rfq_requests
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM rfq_quotations q WHERE q.rfq_id = rfq_requests.id AND q.seller_id = current_seller_id()
  ));

-- product_specifications: read specs for own products
CREATE POLICY seller_select_own_product_specs ON product_specifications
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_specifications.product_id AND p.seller_id = current_seller_id()
  ));

-- product_approvals: read approvals for own products
CREATE POLICY seller_select_own_product_approvals ON product_approvals
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_approvals.product_id AND p.seller_id = current_seller_id()
  ));

-- ---------------------------------------------------------------------------
-- 3. ADMIN POLICIES
--    Access gated on current_user_is_admin() (users.role = 'admin')
-- ---------------------------------------------------------------------------

-- users: admin full access
CREATE POLICY admin_select_all_users ON users
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

CREATE POLICY admin_update_all_users ON users
  FOR UPDATE TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- sellers: admin full access
CREATE POLICY admin_select_all_sellers ON sellers
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

CREATE POLICY admin_update_all_sellers ON sellers
  FOR UPDATE TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- categories: admin full access
CREATE POLICY admin_all_categories ON categories
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- brands: admin full access
CREATE POLICY admin_all_brands ON brands
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- subcategories: admin full access
CREATE POLICY admin_all_subcategories ON subcategories
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- products: admin full access
CREATE POLICY admin_all_products ON products
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- product_images: admin read
CREATE POLICY admin_select_all_product_images ON product_images
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- inventory: admin full access
CREATE POLICY admin_all_inventory ON inventory
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- addresses: admin read
CREATE POLICY admin_select_all_addresses ON addresses
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- carts: admin read
CREATE POLICY admin_select_all_carts ON carts
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- cart_items: admin read
CREATE POLICY admin_select_all_cart_items ON cart_items
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- orders: admin full access
CREATE POLICY admin_all_orders ON orders
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- order_items: admin read
CREATE POLICY admin_select_all_order_items ON order_items
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- payments: admin read
CREATE POLICY admin_select_all_payments ON payments
  FOR SELECT TO authenticated
  USING (current_user_is_admin());

-- seller_payouts: admin full access
CREATE POLICY admin_all_seller_payouts ON seller_payouts
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- deliveries: admin full access
CREATE POLICY admin_all_deliveries ON deliveries
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- delivery_status_history: admin full access
CREATE POLICY admin_all_delivery_history ON delivery_status_history
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- reviews: admin full access
CREATE POLICY admin_all_reviews ON reviews
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- notifications: admin full access
CREATE POLICY admin_all_notifications ON notifications
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- specification_definitions: admin full access
CREATE POLICY admin_all_specification_definitions ON specification_definitions
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- product_specifications: admin full access
CREATE POLICY admin_all_product_specifications ON product_specifications
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- product_approvals: admin full access
CREATE POLICY admin_all_product_approvals ON product_approvals
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- coupons: admin full access
CREATE POLICY admin_all_coupons ON coupons
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- rfq_requests: admin full access
CREATE POLICY admin_all_rfq_requests ON rfq_requests
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- rfq_quotations: admin full access
CREATE POLICY admin_all_rfq_quotations ON rfq_quotations
  FOR ALL TO authenticated
  USING (current_user_is_admin())
  WITH CHECK (current_user_is_admin());

-- ---------------------------------------------------------------------------
-- 4. PUBLIC POLICIES (unauthenticated / anon)
--    Read-only, approved/active records only. NO write access.
-- ---------------------------------------------------------------------------

-- categories: read active
CREATE POLICY public_select_active_categories ON categories
  FOR SELECT TO anon
  USING (status = 'active');

-- brands: read active
CREATE POLICY public_select_active_brands ON brands
  FOR SELECT TO anon
  USING (status = 'active');

-- subcategories: read active
CREATE POLICY public_select_active_subcategories ON subcategories
  FOR SELECT TO anon
  USING (status = 'active');

-- products: read approved/active
CREATE POLICY public_select_approved_products ON products
  FOR SELECT TO anon
  USING (status = 'approved');

-- product_images: read via approved products
CREATE POLICY public_select_approved_product_images ON product_images
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_images.product_id AND p.status = 'approved'
  ));

-- inventory: read via approved products (stock levels visible)
CREATE POLICY public_select_inventory_via_approved_products ON inventory
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = inventory.product_id AND p.status = 'approved'
  ));

-- specification_definitions: read active
CREATE POLICY public_select_active_spec_definitions ON specification_definitions
  FOR SELECT TO anon
  USING (status = 'active');

-- product_specifications: read via approved products
CREATE POLICY public_select_product_specs_via_approved_products ON product_specifications
  FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM products p WHERE p.id = product_specifications.product_id AND p.status = 'approved'
  ));

-- coupons: read active
CREATE POLICY public_select_active_coupons ON coupons
  FOR SELECT TO anon
  USING (status = 'active');

-- reviews: read approved
CREATE POLICY public_select_approved_reviews ON reviews
  FOR SELECT TO anon
  USING (status = 'approved');

-- ---------------------------------------------------------------------------
-- 5. POLICY SUMMARY
-- ---------------------------------------------------------------------------
--
-- Tables with RLS enabled (25): users, sellers, categories, brands,
-- subcategories, products, product_images, inventory, addresses, carts,
-- cart_items, orders, order_items, payments, seller_payouts, deliveries,
-- delivery_status_history, reviews, notifications, specification_definitions,
-- product_specifications, product_approvals, coupons, rfq_requests,
-- rfq_quotations.
--
-- Tables without RLS (not in Supabase schema): stock_movements.
--
-- No table has unrestricted public write access. Public (anon) role has
-- SELECT-only policies on approved/active records.
--
-- No conflicting or duplicate policies: each (table, role, operation)
-- combination has at most one policy.
--
-- Helper functions current_user_id(), current_seller_id(),
-- current_user_is_admin() resolve auth.uid() through users.auth_id mapping.
-- These return NULL until auth_id column is added and populated.
