# PART 1 — CUSTOMER FIXING ROADMAP

**Project:** Construction Marketplace  
**Date:** 2026-11-19

---

## Phase 1: Foundation (Customer Auth + Cart)

**Priority: CRITICAL | Estimated: 2-3 weeks**

1. Implement customer registration (`/api/customer/register`)
2. Implement customer login/logout (`/api/customer/login`, `/api/customer/logout`)
3. Add customer session middleware (`requireCustomer`)
4. Implement server-side cart persistence (`carts`, `cart_items` tables)
5. Add cart sync between localStorage and DB
6. Add `/api/customer/profile` (GET/PATCH)

## Phase 2: Product Discovery

**Priority: HIGH | Estimated: 1-2 weeks**

7. Add `/api/products/:id` (single product detail)
8. Add server-side search (`/api/search?q=...`)
9. Add category filtering to `/api/products?category=...`
10. Add brand filtering (`?brand=...`)
11. Add price range filtering (`?minPrice=...&maxPrice=...`)
12. Add sorting (`?sort=price&dir=asc`)
13. Add pagination (`?page=1&pageSize=20`)
14. Add search suggestions/autocomplete

## Phase 3: Checkout & Orders

**Priority: CRITICAL | Estimated: 2-3 weeks**

15. Implement address management (`/api/customer/addresses` CRUD)
16. Add pincode serviceability check (`/api/pincode/:code`)
17. Implement delivery charge calculation
18. Add GST calculation (server-side)
19. Create order creation API (`POST /api/customer/orders`)
20. Implement order status tracking (`GET /api/customer/orders/:id`)
21. Add order history (`GET /api/customer/orders`)
22. Add order cancellation (`POST /api/customer/orders/:id/cancel`)

## Phase 4: Payments

**Priority: CRITICAL | Estimated: 2-3 weeks**

23. Integrate payment gateway (Razorpay/PayU)
24. Implement payment verification
25. Add COD support with limits
26. Implement payment status tracking
27. Add refund processing

## Phase 5: Enhanced Features

**Priority: MEDIUM | Estimated: 2-4 weeks**

28. Review submission and moderation
29. Coupon application at checkout
30. Wishlist persistence
31. Customer notifications (email/SMS)
32. Related products recommendation
33. Testimonials section
34. Newsletter signup

## Phase 6: Polish & Security

**Priority: LOW | Estimated: 1-2 weeks**

35. Add rate limiting
36. Add CSRF protection
37. Add error boundaries
38. Optimize loading performance
39. Add responsive design improvements
40. Add PWA support

## Recommended Fixing Order

1. **Phase 1** (Auth + Cart) — Foundation for everything else
2. **Phase 2** (Product Discovery) — Improves UX immediately
3. **Phase 3** (Checkout + Orders) — Core business value
4. **Phase 4** (Payments) — Revenue enablement
5. **Phase 5** (Enhanced) — Competitive features
6. **Phase 6** (Polish) — Production readiness

## Dependencies

- Phase 2 depends on Phase 1 (auth for personalized search)
- Phase 3 depends on Phase 1 (auth for orders) and Phase 2 (product details)
- Phase 4 depends on Phase 3 (orders for payments)
- Phase 5 depends on Phase 3 (orders for reviews/coupons)
- Phase 6 is independent

## Estimated Total: 10-16 weeks

(End of fixing roadmap)