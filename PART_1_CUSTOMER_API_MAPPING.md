# PART 1 — CUSTOMER API MAPPING

**Project:** Construction Marketplace  
**Date:** 2026-11-19

---

## Public/Customer-Facing APIs (No Auth Required)

| # | Method | Endpoint | Purpose | Used By | Status |
|---|--------|----------|---------|---------|--------|
| 1 | GET | `/api/health` | DB health check | Frontend (optional) | ✅ |
| 2 | GET | `/api/categories` | List active categories | Category pages | ✅ |
| 3 | GET | `/api/brands` | List brands (requires schema) | Brand page | ⚠️ Schema-gated |
| 4 | GET | `/api/subcategories` | List subcategories (requires schema) | Category pages | ⚠️ Schema-gated |
| 5 | GET | `/api/product-pricing` | Schema readiness flag | Frontend | ✅ |
| 6 | GET | `/api/product-specifications-schema` | Schema readiness flag | Frontend | ✅ |
| 7 | GET | `/api/specification-definitions` | Spec definitions by category | Product pages | ⚠️ Schema-gated |
| 8 | GET | `/api/products` | List approved products | All category pages | ✅ |
| 9 | GET | `/api/product-images/:sellerId/:filename` | Serve product images | Product cards | ✅ |

## Missing Customer APIs

| # | Method | Endpoint | Purpose | Status |
|---|--------|----------|---------|--------|
| 1 | POST | `/api/customer/register` | Customer registration | ❌ MISSING |
| 2 | POST | `/api/customer/login` | Customer login | ❌ MISSING |
| 3 | POST | `/api/customer/logout` | Customer logout | ❌ MISSING |
| 4 | GET | `/api/customer/profile` | Get profile | ❌ MISSING |
| 5 | PATCH | `/api/customer/profile` | Update profile | ❌ MISSING |
| 6 | GET | `/api/customer/addresses` | List addresses | ❌ MISSING |
| 7 | POST | `/api/customer/addresses` | Add address | ❌ MISSING |
| 8 | PATCH | `/api/customer/addresses/:id` | Update address | ❌ MISSING |
| 9 | DELETE | `/api/customer/addresses/:id` | Delete address | ❌ MISSING |
| 10 | POST | `/api/customer/orders` | Create order | ❌ MISSING |
| 11 | GET | `/api/customer/orders` | List orders | ❌ MISSING |
| 12 | GET | `/api/customer/orders/:id` | Order details | ❌ MISSING |
| 13 | POST | `/api/customer/orders/:id/cancel` | Cancel order | ❌ MISSING |
| 14 | GET | `/api/customer/orders/:id/track` | Track order | ❌ MISSING |
| 15 | GET | `/api/search` | Product search | ❌ MISSING |
| 16 | POST | `/api/cart` | Persist cart | ❌ MISSING |
| 17 | POST | `/api/checkout` | Process checkout | ❌ MISSING |
| 18 | POST | `/api/payment` | Process payment | ❌ MISSING |
| 19 | GET | `/api/pincode/:code` | Pincode serviceability | ❌ MISSING |
| 20 | GET | `/api/delivery-charges` | Delivery charge calc | ❌ MISSING |

## Authentication APIs (Seller Only)

| # | Method | Endpoint | Purpose | Status |
|---|--------|----------|---------|--------|
| 1 | POST | `/api/auth/login` | Seller login (HMAC cookie) | ✅ WORKS |
| 2 | POST | `/api/auth/logout` | Logout | ✅ WORKS |
| 3 | GET | `/api/auth/me` | Seller session check | ✅ WORKS |

## Admin APIs (18 endpoints — see Part 2 audit)

## Seller APIs (30+ endpoints — see seller panel)

## Total Customer-Relevant APIs: 9 (all public, read-only)
## Missing Customer APIs: 20

(End of API mapping)