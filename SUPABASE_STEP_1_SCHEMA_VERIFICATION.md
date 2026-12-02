# Supabase Step 1 Schema Verification Report

**Project Name:** Construction Marketplace  
**Date:** November 17, 2026  
**Supabase Project URL:** `https://odnhclwebingjqgefogz.supabase.co`  
**Primary Database Stack:** MySQL (`construction_marketplace`) vs. Supabase PostgreSQL  

---

## Executive Summary

This report provides a comprehensive, read-only verification of the live Supabase database schema, comparing `supabase_schema.sql` against the existing MySQL operational database (`construction_marketplace`) and the Express backend requirements (`server.js`). Live queries against Supabase PostgREST endpoints (`/rest/v1/...`) returned `404 Not Found` for all expected tables, indicating that tables are not yet present in the live Supabase instance. Furthermore, `SUPABASE_SERVICE_ROLE_KEY` was not configured in `.env`, restricting schema introspection via service privileges.

---

## Summary Verification Table

| Verification Item | Status | Details / Observations |
| :--- | :--- | :--- |
| **1. Environment & Credentials Inspection** | **PASS** | `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` present in `.env`. `SUPABASE_SERVICE_ROLE_KEY` was not found in `.env`. No credentials or keys are exposed in this report. |
| **2. Live Supabase API Reachability** | **PASS** | HTTPS connectivity to `https://odnhclwebingjqgefogz.supabase.co` is reachable and responsive. |
| **3. Live Table Existence Check** | **FAIL** | All queries to live tables (`users`, `sellers`, `categories`, `products`, `product_images`, `inventory`) returned HTTP `404 Not Found` via PostgREST. |
| **4. Database Metadata / Catalog Access** | **BLOCKED** | `information_schema` and `pg_catalog` are inaccessible via PostgREST without direct PostgreSQL connection (`DATABASE_URL`) and service role privileges. |
| **5. Users & Authentication Schema** | **FAIL** | `users` table not found in live Supabase instance (defined in `supabase_schema.sql`). MySQL handles active user/auth. |
| **6. Sellers Schema** | **FAIL** | `sellers` table not found in live Supabase instance (defined in `supabase_schema.sql`). MySQL handles active sellers. |
| **7. Categories Schema** | **FAIL** | `categories` table not found in live Supabase instance (defined in `supabase_schema.sql`). MySQL handles active categories. |
| **8. Products & Images Schema** | **FAIL** | `products` and `product_images` tables not found in live Supabase instance (defined in `supabase_schema.sql`). MySQL handles active products. |
| **9. Inventory Schema** | **FAIL** | `inventory` table not found in live Supabase instance (defined in `supabase_schema.sql`). MySQL handles active inventory. |
| **10. Cart & Cart Items Schema** | **NOT TESTED** | Not defined in `supabase_schema.sql`. Handled entirely in MySQL / client storage. |
## Detailed Findings across 12 Application Areas

1. **Users and Authentication**:
   - *Backend Requirement*: `users` table with id, name, email, password, role, timestamps.
   - *Supabase Status*: Defined in `supabase_schema.sql`, but live query returned `404 Not Found`.
   - *MySQL Status*: Fully operational and actively used by Express (`server.js`).

2. **Sellers**:
   - *Backend Requirement*: `sellers` table linked to users with business name, phone, gst number, address, status.
   - *Supabase Status*: Defined in `supabase_schema.sql`, but live query returned `404 Not Found`.
   - *MySQL Status*: Fully operational.

3. **Categories**:
   - *Backend Requirement*: `categories` table with name, slug, status.
   - *Supabase Status*: Defined in `supabase_schema.sql`, but live query returned `404 Not Found`.
   - *MySQL Status*: Fully operational.

4. **Products & Images**:
   - *Backend Requirement*: `products`, `product_images`, along with specification definitions/values, brands, subcategories.
   - *Supabase Status*: Only `products` and `product_images` defined in `supabase_schema.sql`; live queries returned `404 Not Found`. Missing specifications, brands, and subcategories in `supabase_schema.sql`.
   - *MySQL Status*: Fully operational.

5. **Inventory**:
   - *Backend Requirement*: `inventory` table for tracking available quantities and low stock alerts.
   - *Supabase Status*: Defined in `supabase_schema.sql`, but live query returned `404 Not Found`.
   - *MySQL Status*: Fully operational.

6. **Cart and Cart Items**:
   - *Backend Requirement*: Cart persistence and line items.
   - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
   - *MySQL Status*: Operational / client-side sync.

7. **Orders and Order Items**:
   - *Backend Requirement*: `orders`, `order_items`, `product_approvals`.
   - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
   - *MySQL Status*: Fully operational.

8. **Payments**:
   - *Backend Requirement*: Payment tracking and transaction logging.
   - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
   - *MySQL Status*: Operational.

9. **Seller Payouts**:
   - *Backend Requirement*: Payout management for sellers.
   - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
   - *MySQL Status*: Operational.

10. **Deliveries**:
    - *Backend Requirement*: `deliveries` tracking table.
    - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
    - *MySQL Status*: Fully operational.

11. **Reviews**:
    - *Backend Requirement*: Customer reviews and ratings.
    - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
    - *MySQL Status*: Operational.

12. **Notifications**:
    - *Backend Requirement*: System and user notifications.
    - *Supabase Status*: **NOT PRESENT** in `supabase_schema.sql`.
    - *MySQL Status*: Operational.

---

## Missing Tables, Missing Columns, and Data-Type Mismatches

- **Missing Tables in Supabase (`supabase_schema.sql`) compared to Express/MySQL**:
  - `addresses`
  - `carts`, `cart_items`
  - `orders`, `order_items`
  - `payments`
  - `deliveries`
  - `reviews`
  - `notifications`
  - `brands`, `subcategories`
  - `specification_definitions`, `product_specifications`
  - `product_approvals`
  - `seller_payouts`
- **Data-Type & Dialect Differences**:
  - MySQL uses auto-incrementing integers (`INT AUTO_INCREMENT`), whereas PostgreSQL uses `SERIAL` or `IDENTITY`.
  - MySQL uses `DATETIME` / `TIMESTAMP`, whereas PostgreSQL uses `TIMESTAMP WITH TIME ZONE`.
  - MySQL uses ENUMs or VARCHAR with CHECK constraints, whereas PostgreSQL uses native CHECK constraints.

---

## Side-by-Side Schema Comparison (MySQL vs. Supabase PostgreSQL)

| Feature / Aspect | Existing MySQL (`construction_marketplace`) | Supabase PostgreSQL (`supabase_schema.sql`) |
| :--- | :--- | :--- |
| **Operational Status** | Active, primary database for Express backend (`server.js`). | Schema script created, but tables not yet materialized in live Supabase project (HTTP 404). |
| **Table Coverage** | Complete (Users, Sellers, Categories, Products, Inventory, Orders, Order Items, Cart, Payments, Deliveries, Reviews, Notifications, Specs, Approvals, etc.). | Partial (Only Users, Sellers, Categories, Products, Product Images, Inventory). |
| **Primary Keys & Types** | `INT AUTO_INCREMENT` | `SERIAL PRIMARY KEY` |
| **Timestamps** | `DATETIME DEFAULT CURRENT_TIMESTAMP` | `TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP` |
| **Authentication & Auth** | Custom bcrypt password hashing + session cookies. | Supabase Auth compatible columns (`users` table with password hash). |

| **11. Orders & Order Items Schema** | **NOT TESTED** | Not defined in `supabase_schema.sql`. Handled entirely in MySQL. |
| **12. Payments & Payouts Schema** | **NOT TESTED** | Not defined in `supabase_schema.sql`. Handled entirely in MySQL. |
| **13. Deliveries Schema** | **NOT TESTED** | Not defined in `supabase_schema.sql`. Handled entirely in MySQL. |
| **14. Reviews & Notifications Schema** | **NOT TESTED** | Not defined in `supabase_schema.sql`. Handled entirely in MySQL. |
| **15. MySQL vs. Supabase Side-by-Side Comparison** | **PASS** | Completed successfully (MySQL is fully populated and operational; Supabase PostgreSQL schema has not been materialized or populated with backend tables). |

---
