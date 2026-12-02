# PART 1 — CUSTOMER BUGS AND ERRORS

**Project:** Construction Marketplace  
**Date:** 2026-11-19

---

## Critical Bugs

### BUG-1: No Customer Authentication System
- **Severity:** CRITICAL
- **Description:** No customer registration, login, or session management exists. `/api/auth/login` only handles seller login.
- **Impact:** Customers cannot create accounts, log in, or access personalized features.
- **Location:** `server.js` — no `/api/customer/*` auth endpoints; `AuthPage.jsx` only supports seller/admin roles.

### BUG-2: Checkout Completely Disabled
- **Severity:** CRITICAL
- **Description:** "Place order" button is disabled. Checkout page explicitly states "Order placement is disabled. The backend currently has no customer checkout, delivery-charge, or payment/order API."
- **Impact:** No orders can be placed. Core e-commerce functionality non-functional.
- **Location:** `CheckoutPage.jsx` line 63

### BUG-3: No Order Creation API
- **Severity:** CRITICAL
- **Description:** No `/api/orders` or `/api/customer/orders` endpoint exists in `server.js`.
- **Impact:** Even if checkout UI were enabled, no order would be created.
- **Location:** `server.js` — 0 order creation endpoints for customers

### BUG-4: Cart Not Persisted to Database
- **Severity:** HIGH
- **Description:** Cart stored only in `localStorage`. No server-side cart persistence. Cart lost on browser clear.
- **Impact:** No cross-device cart sync; no cart recovery.
- **Location:** `App.jsx` — `readStoredState(CART_KEY, [])`

### BUG-5: No Payment Integration
- **Severity:** CRITICAL
- **Description:** No payment gateway, no COD system, no payment verification. Checkout explicitly blocks payment.
- **Impact:** No revenue can be collected.
- **Location:** `CheckoutPage.jsx` — "Payment integration not available"

## High Bugs

### BUG-6: No Customer Address Management
- **Severity:** HIGH
- **Description:** Address service explicitly unavailable. No address list/add/edit endpoint.
- **Impact:** Delivery impossible.
- **Location:** `CheckoutPage.jsx` — "Customer address service unavailable"

### BUG-7: No GST Calculation
- **Severity:** HIGH
- **Description:** No GST calculation anywhere in frontend or backend.
- **Impact:** Tax compliance issue; incorrect pricing.
- **Location:** No GST logic found in any file

### BUG-8: No Delivery Charge System
- **Severity:** HIGH
- **Description:** Delivery charges "Unavailable" in checkout. No delivery charge API.
- **Impact:** Cannot calculate final order total.
- **Location:** `CheckoutPage.jsx` — "Delivery charges: Unavailable"

### BUG-9: No Pincode Serviceability Check
- **Severity:** HIGH
- **Description:** No pincode validation or serviceability check.
- **Impact:** Cannot determine delivery eligibility.
- **Location:** No pincode-related code found

### BUG-10: Account Page is Static Placeholder
- **Severity:** MEDIUM
- **Description:** `AccountPage.jsx` shows static content only. No profile, address, or order management.
- **Impact:** No customer account functionality.
- **Location:** `AccountPage.jsx` (46 lines, no API calls)

## Medium Bugs

### BUG-11: Search is Client-Side Only
- **Severity:** MEDIUM
- **Description:** Search filters `approvedProducts` array in memory. No server-side search.
- **Impact:** Poor performance with large catalogs; no search suggestions.
- **Location:** `App.jsx` — `approvedProducts.filter(...)`

### BUG-12: No Product Detail Page Backend
- **Severity:** MEDIUM
- **Description:** `ProductPage` uses `databaseProducts` array (client-side). No `/api/products/:id` endpoint.
- **Impact:** Product details not fetched individually; relies on full list load.
- **Location:** `server.js` — no `/api/products/:id` endpoint

### BUG-13: No Category Filter on Product Listing
- **Severity:** MEDIUM
- **Description:** Category pages show all approved products, not filtered by category.
- **Impact:** Poor UX; users see irrelevant products.
- **Location:** `CategoryPage` / category components

### BUG-14: Product Images May Break
- **Severity:** MEDIUM
- **Description:** Image URLs from `product_images` table; no fallback for missing images.
- **Impact:** Broken image icons possible.
- **Location:** Product card components

### BUG-15: No Pagination on Product Listing
- **Severity:** MEDIUM
- **Description:** All approved products loaded at once. No pagination.
- **Impact:** Performance issues with large catalogs.
- **Location:** `/api/products` returns all rows; frontend renders all

## Low Bugs

### BUG-16: Unused Imports in App.jsx
- **Severity:** LOW
- **Description:** Several imports may be unused (e.g., `AdminPage`).
- **Impact:** Minor bundle size increase.

### BUG-17: No Loading State for Cart
- **Severity:** LOW
- **Description:** Cart operations have no loading indicators.
- **Impact:** Minor UX issue.

### BUG-18: No Error Boundary
- **Severity:** LOW
- **Description:** No React error boundary. Unhandled errors crash the app.
- **Impact:** Poor error recovery.

## Total Bugs: 18 (5 Critical, 5 High, 5 Medium, 3 Low)

(End of bugs report)