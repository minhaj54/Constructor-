# PART 1 — CUSTOMER PAGE INVENTORY

**Project:** Construction Marketplace (`C:\Users\saqui\OneDrive\Desktop\constructor`)  
**Date:** 2026-11-19

---

## Customer-Facing Pages

| # | Route | Component | Status | Backend API |
|---|-------|-----------|--------|-------------|
| 1 | `/` | `MarketplaceHomePage` | ✅ Active | `/api/products`, `/api/categories` |
| 2 | `/category` | `CategoryPage` | ✅ Active | `/api/products` |
| 3 | `/category/:slug` | Category components (10) | ✅ Active | `/api/products` |
| 4 | `/product/:id` | `ProductPage` | ✅ Active | `/api/products` |
| 5 | `/brand/:slug` | `BrandPage` | ✅ Active | `/api/brands` |
| 6 | `/deals` | `DealsPage` | ✅ Active | `/api/products` |
| 7 | `/cart` | `CartPage` | ✅ Active | None (localStorage) |
| 8 | `/buy-now` | `BuyNowPage` | ✅ Active | `/api/products` |
| 9 | `/checkout` | `CheckoutPage` | ⚠️ Blocked | None (no backend) |
| 10 | `/order-success` | `OrderSuccessPage` | ✅ Active | None |
| 11 | `/login` | `AuthPage` | ❌ No customer login | `/api/auth/login` (seller only) |
| 12 | `/seller/login` | `AuthPage` (seller) | ✅ Active | `/api/auth/login` |
| 13 | `/account` | `AccountPage` | ⚠️ Static placeholder | None |
| 14 | `/admin` | `SuperAdminPage` | ✅ Active | Admin APIs |
| 15 | `/seller` | `SellerPanelPage` | ✅ Active | Seller APIs |

## Contractor Tool Pages (10)

| # | Route | Component | Status |
|---|-------|-----------|--------|
| 16 | `/contractor-pricing` | `ContractorPricingPage` | ✅ Active |
| 17 | `/contractor-pricing/estimator` | `BuildingCostEstimatorPage` | ✅ Active |
| 18 | `/contractor-pricing/boq` | `BOQGeneratorPage` | ✅ Active |
| 19 | `/contractor-pricing/material-calculator` | `MaterialCalculatorPage` | ✅ Active |
| 20 | `/contractor-pricing/suppliers` | `SupplierComparisonPage` | ✅ Active |
| 21 | `/contractor-pricing/quotation` | `ContractorQuotationPage` | ✅ Active |
| 22 | `/contractor-pricing/projects` | `ProjectManagementPage` | ✅ Active |
| 23 | `/contractor-pricing/budget-planner` | `BudgetPlannerPage` | ✅ Active |
| 24 | `/contractor-pricing/timeline` | `ConstructionTimelinePage` | ✅ Active |
| 25 | `/contractor-pricing/labour-calculator` | `LabourCostCalculatorPage` | ✅ Active |

## Footer Info Pages (14)

| # | Route | Component | Status |
|---|-------|-----------|--------|
| 26-39 | `/privacy-policy`, `/terms-and-conditions`, etc. | `FooterInfoPage` | ✅ Active |

## Category Pages (10)

| # | Route | Component | Status |
|---|-------|-----------|--------|
| 40 | `/category/cement` | `CementPage` | ✅ Active |
| 41 | `/category/steel-tmt` | `SteelPage` | ✅ Active |
| 42 | `/category/paints` | `PaintsPage` | ✅ Active |
| 43 | `/category/plumbing` | `PlumbingPage` | ✅ Active |
| 44 | `/category/electricals` | `ElectricalPage` | ✅ Active |
| 45 | `/category/tools-safety` | `ToolsSafetyPage` | ✅ Active |
| 46 | `/category/sanitary-bath` | `SanitaryBathPage` | ✅ Active |
| 47 | `/category/bricks-blocks` | `BricksBlocksPage` | ✅ Active |
| 48 | `/category/plywood-hardware` | `PlywoodHardwarePage` | ✅ Active |
| 49 | `/category/sand-aggregate` | `SandAggregatePage` | ✅ Active |

## Total Pages: 49

## Missing Pages

| Page | Status |
|------|--------|
| Customer registration | ❌ MISSING |
| Customer login | ❌ MISSING |
| Customer profile | ❌ MISSING |
| Order history | ❌ MISSING |
| Order tracking | ❌ MISSING |
| Address management | ❌ MISSING |
| Wishlist (dedicated page) | ❌ MISSING |
| Payment page | ❌ MISSING |

(End of inventory)