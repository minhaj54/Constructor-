import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Header, Footer } from './components/SiteChrome';
import CalculatorModal from './components/CalculatorModal';
import HomePage from './pages/HomePage';
import MarketplaceHomePage, { bestsellerProducts, homeProducts } from './pages/MarketplaceHomePage';
import BrandPage from './pages/BrandPage';
import DealsPage from './pages/DealsPage';
import CategoryPage from './pages/CategoryPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import BuyNowPage from './pages/BuyNowPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderSuccessPage from './pages/OrderSuccessPage';
import AccountPage from './pages/AccountPage';
import AdminPage from './pages/AdminPage';
import SuperAdminPage from './pages/SuperAdminPage';
import SellerPanelPage from './pages/SellerPanelPage';
import AuthPage from './pages/AuthPage';
import FooterInfoPage from './pages/FooterInfoPage';
import HeroCarousel from './components/home/HeroCarousel';
import ServiceBenefits from './components/home/ServiceBenefits';
import CementPage from './pages/categories/CementPage';
import SteelPage from './pages/categories/SteelPage';
import PaintsPage from './pages/categories/PaintsPage';
import PlumbingPage from './pages/categories/PlumbingPage';
import ElectricalPage from './pages/categories/ElectricalPage';
import ToolsSafetyPage from './pages/categories/ToolsSafetyPage';
import SanitaryBathPage from './pages/categories/SanitaryBathPage';
import BricksBlocksPage from './pages/categories/BricksBlocksPage';
import PlywoodHardwarePage from './pages/categories/PlywoodHardwarePage';
import SandAggregatePage from './pages/categories/SandAggregatePage';
import { baseProducts } from './data';
import { cementProducts } from './pages/categories/CementPage';
import { steelProducts } from './pages/categories/SteelPage';
import { paintsProducts } from './pages/categories/PaintsPage';
import { plumbingProducts } from './pages/categories/PlumbingPage';
import { electricalProducts } from './pages/categories/ElectricalPage';
import { toolsSafetyProducts } from './pages/categories/ToolsSafetyPage';
import { sanitaryProducts } from './pages/categories/SanitaryBathPage';
import { plywoodProducts } from './pages/categories/PlywoodHardwarePage';
import { bricksProducts } from './pages/categories/BricksBlocksPage';
import { sandProducts } from './pages/categories/SandAggregatePage';
import SellerLoginUnavailable from './pages/SellerLoginUnavailable';
import { SELLER_LOGIN_ENABLED } from './config/sellerLoginFlag';

const ContractorPricingPage = lazy(() => import('./pages/ContractorPricingPage'));
const BuildingCostEstimatorPage = lazy(() => import('./pages/BuildingCostEstimatorPage'));
const BOQGeneratorPage = lazy(() => import('./pages/BOQGeneratorPage'));
const MaterialCalculatorPage = lazy(() => import('./pages/MaterialCalculatorPage'));
const SupplierComparisonPage = lazy(() => import('./pages/SupplierComparisonPage'));
const ContractorQuotationPage = lazy(() => import('./pages/ContractorQuotationPage'));
const ProjectManagementPage = lazy(() => import('./pages/ProjectManagementPage'));
const BudgetPlannerPage = lazy(() => import('./pages/BudgetPlannerPage'));
const ConstructionTimelinePage = lazy(() => import('./pages/ConstructionTimelinePage'));
const LabourCostCalculatorPage = lazy(() => import('./pages/LabourCostCalculatorPage'));

const categoryPages = {
  cement: CementPage,
  'steel-tmt': SteelPage,
  paints: PaintsPage,
  plumbing: PlumbingPage,
  electricals: ElectricalPage,
  'tools-safety': ToolsSafetyPage,
  'sanitary-bath': SanitaryBathPage,
  'bricks-blocks': BricksBlocksPage,
  'plywood-hardware': PlywoodHardwarePage,
  'sand-aggregate': SandAggregatePage,
};

const footerInfoPaths = new Set([
  '/privacy-policy',
  '/terms-and-conditions',
  '/shipping-policy',
  '/cancellation-refund-policy',
  '/seller-guidelines',
  '/new-arrivals',
  '/about-us',
  '/contact-us',
  '/careers',
  '/faq',
  '/seller-support',
]);

const CATALOG_KEY = 'constructor_catalog_products';
const CART_KEY = 'constructor_cart_items';
const WISHLIST_KEY = 'constructor_wishlist_product_ids';

function normalizeDatabaseProduct(product) {
  const price = Number(product.price);
  const rawDiscountPrice = product.discountPrice == null ? null : Number(product.discountPrice);
  const discountPrice = rawDiscountPrice > 0 && rawDiscountPrice < price ? rawDiscountPrice : price;
  const rawMrp = product.mrp == null ? null : Number(product.mrp);
  const mrp = Number.isFinite(rawMrp) && rawMrp > 0 ? rawMrp : null;
  const availableQuantity = Number(product.availableQuantity ?? product.stock ?? 0);
  const saving = mrp && mrp > price
    ? `${Math.round((1 - price / mrp) * 100)}% off`
    : discountPrice < price
      ? `${Math.round((1 - discountPrice / price) * 100)}% off`
      : '';
  return {
    ...product,
    id: `db-${product.id}`,
    title: product.name,
    price,
    discountPrice,
    mrp,
    saving,
    brand: product.brand || '',
    stock: availableQuantity > 0 ? `${availableQuantity.toLocaleString('en-IN')} available` : 'Out of stock',
    availableQuantity,
    minimumOrderQuantity: Number(product.minimumOrderQuantity || 1),
    approved: product.status === 'approved',
    active: product.active !== false,
  };
}

function getAvailableQuantity(product) {
  const rawQuantity = product.availableQuantity ?? (typeof product.stock === 'number' ? product.stock : null);
  const numericQuantity = rawQuantity == null || rawQuantity === '' ? NaN : Number(rawQuantity);
  if (Number.isFinite(numericQuantity)) return Math.max(0, numericQuantity);
  const stockMatch = String(product.stock || '').match(/(\d+(?:\.\d+)?)\s*(?:available|left|in stock)/i);
  return stockMatch ? Math.max(0, Number(stockMatch[1])) : null;
}

function getMinimumQuantity(product) {
  return Math.max(1, Math.ceil(Number(product.minimumOrderQuantity) || 1));
}

function readStoredState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Unable to read ${key} from localStorage`, error);
    return fallback;
  }
}

function getRoute(path) {
  if (footerInfoPaths.has(path)) return { page: 'footer-info', slug: path.slice(1) };
  if (path.startsWith('/product/')) return { page: 'product', id: path.split('/')[2] };
  if (path.startsWith('/brand/')) return { page: 'brand' };
  if (path === '/deals') return { page: 'deals' };
  if (path === '/contractor-pricing') return { page: 'contractor-pricing' };
  if (path === '/contractor-pricing/estimator') return { page: 'building-cost-estimator' };
  if (path === '/contractor-pricing/boq') return { page: 'boq-generator' };
  if (path === '/contractor-pricing/material-calculator') return { page: 'material-calculator' };
  if (path === '/contractor-pricing/suppliers') return { page: 'supplier-comparison' };
  if (path === '/contractor-pricing/quotation') return { page: 'contractor-quotation' };
  if (path === '/contractor-pricing/projects') return { page: 'project-management' };
  if (path === '/contractor-pricing/budget-planner') return { page: 'budget-planner' };
  if (path === '/contractor-pricing/timeline') return { page: 'construction-timeline' };
  if (path === '/contractor-pricing/labour-calculator') return { page: 'labour-cost-calculator' };
  if (path.startsWith('/category/')) {
    const slug = path.replace('/category/', '').split('/')[0];
    return { page: 'category-page', slug };
  }
  if (path === '/category') return { page: 'category' };
  if (path === '/cart') return { page: 'cart' };
  if (path === '/buy-now') return { page: 'buy-now' };
  if (path === '/checkout') return { page: 'checkout' };
  if (path === '/order-success') return { page: 'order-success' };
  if (path === '/login') return { page: 'login' };
  if (path === '/seller/login') {
    return { page: SELLER_LOGIN_ENABLED ? 'seller-login' : 'seller-login-unavailable' };
  }
  if (path === '/account') return { page: 'account' };
  if (path === '/admin') return { page: 'admin' };
  if (path === '/seller' || path.startsWith('/seller/')) {
    return { page: 'seller' };
  }
  return { page: 'home' };
}

export default function App() {
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const route = getRoute(routerLocation.pathname);
  const [b2b, setB2b] = useState(true);
  const [language, setLanguage] = useState('ENG');
  const [location, setLocation] = useState(() => readStoredState('constructor_delivery_location', 'Add location'));
  const [cart, setCart] = useState(() => readStoredState(CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState(() => readStoredState(WISHLIST_KEY, []));
  const [search, setSearch] = useState('');
  const [catalogProducts, setCatalogProducts] = useState(() => readStoredState(CATALOG_KEY, baseProducts));
  const [activeRole, setActiveRole] = useState(() => readStoredState('constructor_active_role', null));
  const [calculator, setCalculator] = useState(null);
  const [toast, setToast] = useState('');

  const databaseProducts = useMemo(() => catalogProducts.filter((product) => product.approved !== false && product.active !== false), [catalogProducts]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  useEffect(() => {
    localStorage.setItem('constructor_delivery_location', JSON.stringify(location));
  }, [location]);

  useEffect(() => {
    localStorage.setItem(CATALOG_KEY, JSON.stringify(catalogProducts));
  }, [catalogProducts]);

  useEffect(() => {
    if (activeRole) {
      localStorage.setItem('constructor_active_role', JSON.stringify(activeRole));
    } else {
      localStorage.removeItem('constructor_active_role');
    }
  }, [activeRole]);

  useEffect(() => {
    const handleClick = (event) => {
      if (event.defaultPrevented) return;
      const link = event.target.closest('a');
      if (!link || link.target === '_blank' || link.origin !== window.location.origin) return;
      event.preventDefault();
      navigate(link.pathname + link.search + link.hash);
      if (link.hash) {
        window.requestAnimationFrame(() => document.querySelector(link.hash)?.scrollIntoView());
      } else {
        window.scrollTo(0, 0);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [navigate]);

  const cartCount = useMemo(() => cart.reduce((total, item) => total + item.quantity, 0), [cart]);
  function addToCart(product, quantity = 1) {
    const minimumOrderQuantity = getMinimumQuantity(product);
    const requestedQuantity = Number(quantity);
    const existingQuantity = Number(cart.find((item) => item.id === product.id)?.quantity || 0);
    const nextQuantity = existingQuantity + requestedQuantity;
    const availableQuantity = getAvailableQuantity(product);
    const unitPrice = Number(product.discountPrice ?? product.price);
    const stockText = String(product.stock || '');
    const explicitlyOutOfStock = /out of stock|unavailable|sold out/i.test(stockText);
    let validationMessage = '';
    if (!Number.isInteger(requestedQuantity) || requestedQuantity < 1) {
      validationMessage = 'Enter a valid product quantity.';
    } else if (product.availabilityStatus === 'unavailable' || product.active === false || product.approved === false) {
      validationMessage = 'This product is no longer available.';
    } else if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      validationMessage = 'This product does not have a valid price.';
    } else if (explicitlyOutOfStock || availableQuantity != null && availableQuantity < minimumOrderQuantity) {
      validationMessage = 'This product is out of stock.';
    } else if (nextQuantity < minimumOrderQuantity) {
      validationMessage = `Minimum order quantity is ${minimumOrderQuantity}${product.unit ? ` ${product.unit}` : ''}.`;
    } else if (availableQuantity != null && nextQuantity > availableQuantity) {
      validationMessage = `Only ${Math.max(0, availableQuantity - existingQuantity)} more ${product.unit || 'units'} available.`;
    }
    if (validationMessage) {
      setToast(validationMessage);
      window.setTimeout(() => setToast(''), 2200);
      return false;
    }
    setCart((current) => { const existing = current.find((item) => item.id === product.id); return existing ? current.map((item) => item.id === product.id ? { ...item, quantity: Number(item.quantity || 0) + requestedQuantity } : item) : [...current, { ...product, quantity: requestedQuantity }]; });
    setToast(`${product.title.split(',')[0]} added to cart`);
    window.setTimeout(() => setToast(''), 2200);
    return true;
  }
  function toggleWishlist(product) {
    setWishlistIds((current) => current.includes(product.id)
      ? current.filter((id) => id !== product.id)
      : [...current, product.id]);
  }
  async function handleRoleLogin(role, credentials) {
    if (!SELLER_LOGIN_ENABLED && role === 'seller') {
      throw new Error('Seller login is temporarily disabled.');
    }
    if (role === 'seller') {
      throw new Error('Seller login is temporarily disabled.');
    } else if (role === 'admin') {
      setActiveRole(role);
      navigate('/admin');
    } else {
      navigate('/login');
    }
  }

  function handleLogout() {
    setActiveRole(null);
  }

  function navigateTo(href) {
    navigate(href);
    window.scrollTo(0, 0);
  }

  function updateProductApproval(id, changes) {
    setCatalogProducts((current) => current.map((product) => product.id === id ? { ...product, ...changes } : product));
  }
  function removeFromCart(id) { setCart((current) => current.map((item) => item.id === id ? { ...item, quantity: Math.max(getMinimumQuantity(item), Number(item.quantity || 0) - 1) } : item)); }
  function clearCart(id) { setCart((current) => current.filter((item) => item.id !== id)); }

  const approvedProducts = catalogProducts.filter((product) => product.approved !== false && product.active !== false);
  const brandProducts = [...approvedProducts, ...homeProducts, ...baseProducts, ...cementProducts, ...steelProducts, ...paintsProducts, ...plumbingProducts, ...electricalProducts, ...sanitaryProducts, ...plywoodProducts, ...bricksProducts, ...sandProducts];
  const dealProducts = [...approvedProducts, ...homeProducts, ...cementProducts, ...steelProducts, ...paintsProducts, ...plumbingProducts, ...electricalProducts];
  const contractorProducts = [...approvedProducts, ...brandProducts];
  const page = route.page === 'brand' ? <Routes><Route path="/brand/:brandSlug" element={<BrandPage products={brandProducts} b2b={b2b} onCalculate={setCalculator} onAdd={addToCart} onWishlistToggle={toggleWishlist} wishlistIds={wishlistIds} />} /></Routes> : route.page === 'deals' ? <Routes><Route path="/deals" element={<DealsPage products={dealProducts} b2b={b2b} onCalculate={setCalculator} onAdd={addToCart} onWishlistToggle={toggleWishlist} wishlistIds={wishlistIds} />} /></Routes> : route.page === 'footer-info' ? <Routes><Route path={`/${route.slug}`} element={<FooterInfoPage slug={route.slug} />} /></Routes> : route.page === 'contractor-pricing' ? <ContractorPricingPage /> : route.page === 'building-cost-estimator' ? <BuildingCostEstimatorPage products={contractorProducts} b2b={b2b} onAdd={addToCart} /> : route.page === 'boq-generator' ? <BOQGeneratorPage products={contractorProducts} onAdd={addToCart} /> : route.page === 'material-calculator' ? <MaterialCalculatorPage products={contractorProducts} onAdd={addToCart} /> : route.page === 'supplier-comparison' ? <SupplierComparisonPage products={contractorProducts} /> : route.page === 'contractor-quotation' ? <ContractorQuotationPage products={contractorProducts} /> : route.page === 'project-management' ? <ProjectManagementPage /> : route.page === 'budget-planner' ? <BudgetPlannerPage /> : route.page === 'construction-timeline' ? <ConstructionTimelinePage /> : route.page === 'labour-cost-calculator' ? <LabourCostCalculatorPage /> : route.page === 'category' ? <CategoryPage products={approvedProducts} b2b={b2b} onCalculate={setCalculator} onAdd={addToCart} /> : route.page === 'category-page' ? (() => {
    const CategoryComponent = categoryPages[route.slug] || CategoryPage;
    return <CategoryComponent
      products={databaseProducts}
      b2b={b2b}
      onCalculate={setCalculator}
      onAdd={addToCart}
      onBuyNow={(product, quantity = 1) => {
        navigate(`/buy-now?product=${encodeURIComponent(product.id)}`, { state: { product, quantity } });
        window.scrollTo(0, 0);
      }}
      onWishlistToggle={toggleWishlist}
      wishlistIds={wishlistIds}
      cart={cart}
    />;
  })() : route.page === 'product' ? <ProductPage products={[...databaseProducts, ...approvedProducts, ...brandProducts, ...bestsellerProducts]} id={route.id} b2b={b2b} onCalculate={setCalculator} onAdd={addToCart} onWishlistToggle={toggleWishlist} wishlistIds={wishlistIds} onBuyNow={(product, quantity = 1) => {
    navigate(`/buy-now?product=${encodeURIComponent(product.id)}`, { state: { product, quantity } });
    window.scrollTo(0, 0);
  }      } /> : route.page === 'buy-now' ? <BuyNowPage products={databaseProducts} /> : route.page === 'checkout' ? <CheckoutPage cart={cart} /> : route.page === 'order-success' ? <OrderSuccessPage /> : route.page === 'cart' ? <CartPage cart={cart} onAdd={addToCart} onRemove={removeFromCart}       onClear={clearCart} onCheckout={() => navigateTo('/checkout')} /> : route.page === 'login' ? <AuthPage role={null} onLogin={handleRoleLogin} /> : route.page === 'seller-login' ? <AuthPage role="seller" onLogin={handleRoleLogin} /> : route.page === 'seller-login-unavailable' ? <SellerLoginUnavailable /> : route.page === 'account' ? <AccountPage b2b={b2b} location={location} /> : route.page === 'seller' ? <SellerPanelPage /> : route.page === 'admin' ? <SuperAdminPage products={catalogProducts} onUpdateProductApproval={updateProductApproval} /> : <><HeroCarousel /><ServiceBenefits /><MarketplaceHomePage products={approvedProducts} b2b={b2b} onCalculate={setCalculator} onAdd={addToCart} onBuyNow={(product, quantity = 1) => { navigate(`/buy-now?product=${encodeURIComponent(product.id)}`, { state: { product, quantity } }); window.scrollTo(0, 0); }} onWishlistToggle={toggleWishlist} wishlistIds={wishlistIds} search={search} /></>;
  if (route.page === 'admin' || route.page === 'seller') return page;
  return <div className="app-shell"><Header b2b={b2b} setB2b={setB2b} language={language} setLanguage={setLanguage} location={location} setLocation={setLocation} search={search} setSearch={setSearch} cartCount={cartCount} products={approvedProducts} onNavigate={navigateTo} onLogout={handleLogout} /><Suspense fallback={<div className="contractor-page-loading" role="status">Loading contractor workspace…</div>}>{page}</Suspense><Footer />{calculator && <CalculatorModal product={calculator} onClose={() => setCalculator(null)} onAdd={addToCart} />}{toast && <div className="toast"><BadgeCheck size={17} /> {toast}</div>}<a href="https://wa.me/917061193107" target="_blank" rel="noopener noreferrer" className="whatsapp-fab" aria-label="Chat on WhatsApp"><img src="https://cdn-icons-png.flaticon.com/512/2504/2504845.png" alt="WhatsApp" /></a></div>;
}
