import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, AlertCircle, AlertTriangle, ArrowLeft, ArrowUpDown, BarChart3, Bell, Box, Building2, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardList, Clock, Download, DollarSign, Edit3, Eye, FileText, Filter, Headphones, History, ImagePlus, LayoutDashboard,
  LogOut, Menu, Minus, MoreHorizontal, Package, Pencil, Plus, RotateCcw, Search, Settings, ShieldCheck, ShoppingBag, ShoppingCart, Trash2,
  Truck, Upload, UserPlus, Users, Wallet, X, XCircle, WandSparkles, RefreshCw, TrendingUp,
} from 'lucide-react';

const groups = [
  { label: 'Workspace', items: [['Dashboard', LayoutDashboard], ['Analytics', BarChart3]] },
  { label: 'Catalog', items: [['Products', Package], ['Inventory', Box], ['AI Tools', WandSparkles]] },
  { label: 'Commerce', items: [['Orders', ShoppingCart], ['Customers', Users], ['Delivery', Truck]] },
  { label: 'Money', items: [['Sales & Earnings', DollarSign], ['Payouts', Wallet], ['Reviews', ShieldCheck]] },
  { label: 'Business', items: [['Business Profile', Building2], ['Notifications', Bell], ['Settings', Settings]] },
];

const sellerRoutePages = {
  '/seller/dashboard': 'Dashboard',
  '/seller/products': 'Products',
  '/seller/products/new': 'Add Product',
  '/seller/inventory': 'Inventory',
  '/seller/ai-tools': 'AI Tools',
  '/seller/orders': 'Orders',
  '/seller/delivery': 'Delivery',
  '/seller/customers': 'Customers',
  '/seller/profile': 'Business Profile',
  '/seller/analytics': 'Analytics',
  '/seller/sales': 'Sales & Earnings',
  '/seller/payouts': 'Payouts',
  '/seller/reviews': 'Reviews',
  '/seller/notifications': 'Notifications',
  '/seller/settings': 'Settings',
};

const sellerPageRoutes = Object.fromEntries(
  Object.entries(sellerRoutePages).map(([path, page]) => [page, path]),
);

const deliveryStatusLabels = {
  pending: 'Pending',
  processing: 'Processing',
  ready_for_dispatch: 'Ready for dispatch',
  assigned: 'Assigned',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  failed: 'Failed',
};
const deliveryStatusTransitions = {
  pending: ['processing', 'assigned', 'failed'],
  processing: ['ready_for_dispatch', 'assigned', 'failed'],
  ready_for_dispatch: ['assigned', 'picked_up', 'failed'],
  assigned: ['picked_up', 'failed'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['out_for_delivery', 'delivered', 'failed'],
  out_for_delivery: ['delivered', 'failed'],
  delivered: [],
  failed: ['assigned'],
};

const orderStatusTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

function getAllowedOrderTransitions(currentStatus) {
  const current = String(currentStatus || '').toLowerCase();
  const allowed = orderStatusTransitions[current] || [];
  return [current, ...allowed];
}

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const displayStatus = (value) => ({
  pending: 'Pending',
  assigned: 'Assigned',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  failed: 'Failed',
  confirmed: 'Confirmed',
  pending_approval: 'Pending approval',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  approved: 'Approved',
  rejected: 'Rejected',
  inactive: 'Inactive',
  open: 'Open',
  quoted: 'Quoted',
  submitted: 'Submitted',
  accepted: 'Accepted',
  expired: 'Expired',
  closed: 'Closed',
  ready_for_dispatch: 'Ready for dispatch',
  paid: 'Paid',
  success: 'Paid',
  refunded: 'Refunded',
})[value] || value;

const productImageTypes = {
  jpg: { mimeType: 'image/jpeg', matches: (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  jpeg: { mimeType: 'image/jpeg', matches: (bytes) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  png: { mimeType: 'image/png', matches: (bytes) => bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value) },
  webp: { mimeType: 'image/webp', matches: (bytes) => bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP' },
};

async function validateProductImageFile(file) {
  if (file.size > 5 * 1024 * 1024) return 'Each image must be 5 MB or smaller.';
  const extension = file.name.split('.').pop()?.toLowerCase();
  const imageType = productImageTypes[extension];
  if (!imageType) return 'Only JPG, JPEG, PNG, and WEBP images are supported.';
  if (file.type !== imageType.mimeType) return 'The selected image type does not match its file extension.';

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!imageType.matches(bytes)) return 'The file contents are not a valid supported image.';
  return '';
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const body = await response.text();
  let data = null;
  let invalidJson = false;
  if (body.trim()) {
    try {
      data = JSON.parse(body);
    } catch {
      invalidJson = true;
    }
  }
  if (response.status === 204) return null;
  if (!response.ok) {
    const bodyIssue = invalidJson ? 'an invalid response' : 'an empty response';
    const error = new Error(data?.error || `The seller service returned ${body.trim() ? bodyIssue : 'an empty response'} for ${path} (HTTP ${response.status}).`);
    error.status = response.status;
    error.code = data?.code;
    error.data = data;
    throw error;
  }
  if (invalidJson || !body.trim()) {
    const bodyIssue = invalidJson ? 'invalid JSON' : 'an empty response';
    const error = new Error(`The seller service returned ${bodyIssue} for ${path} (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function Badge({ value }) {
  const text = displayStatus(value);
  const tone = String(text).toLowerCase().replaceAll(' ', '-');
  return <span className={`sp-badge sp-badge-${tone}`}>{text}</span>;
}

function Stat({ label, value, note, icon: Icon, tone = '' }) {
  return <div className="sp-stat"><span className={`sp-stat-icon ${tone}`}><Icon size={17} /></span><div><small>{label}</small><strong>{value}</strong><em>{note}</em></div></div>;
}

function trendLabel(row, period) {
  const raw = String(row.date ?? row.period ?? '');
  if (!raw || period === 'yearly') return raw;
  const date = new Date(`${raw.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString('en-IN', period === 'monthly'
    ? { month: 'short', year: '2-digit' }
    : { month: 'short', day: 'numeric' });
}

function SellerTrendChart({ data, metric, period }) {
  if (!Array.isArray(data) || !data.length) {
    return <EmptyState>No trend data is available for this period.</EmptyState>;
  }
  const values = data.map((row) => {
    const value = Number(row[metric] || 0);
    return Number.isFinite(value) ? value : 0;
  });
  const max = Math.max(1, ...values);
  const width = 720;
  const height = 220;
  const left = 14;
  const right = width - 14;
  const top = 14;
  const bottom = height - 20;
  const points = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : left + (index / (values.length - 1)) * (right - left);
    const y = bottom - (value / max) * (bottom - top);
    return [x, y];
  });
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ');
  const area = `${line} L ${right} ${bottom} L ${left} ${bottom} Z`;
  const labelIndexes = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];
  return <>
    <div className="sp-dashboard-chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
        aria-label={`${metric === 'sales' ? 'Revenue' : 'Order count'} trend`}>
        <defs>
          <linearGradient id="seller-dashboard-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#064E3B" stopOpacity=".22" />
            <stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = top + (bottom - top) * fraction;
          return <line key={fraction} x1={left} x2={right} y1={y} y2={y} className="sp-dashboard-gridline" />;
        })}
        <path d={area} fill="url(#seller-dashboard-area)" />
        <path d={line} className="sp-dashboard-trend-line" />
        {points.length > 0 && <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="4" className="sp-dashboard-trend-dot" />}
      </svg>
    </div>
    <div className="sp-dashboard-chart-labels">
      {labelIndexes.map((index) => <span key={`${index}-${trendLabel(data[index], period)}`}>{trendLabel(data[index], period)}</span>)}
    </div>
  </>;
}

function EmptyState({ children }) {
  return <div className="sp-empty" role="status">{children}</div>;
}

export default function SellerPanelPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const routePage = sellerRoutePages[location.pathname] || 'Dashboard';
  const [page, setPage] = useState(routePage);
  const [drawer, setDrawer] = useState(false);
  const [profile, setProfile] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [filterSchemaReady, setFilterSchemaReady] = useState(true);
  const [pricingSchemaReady, setPricingSchemaReady] = useState(true);
  const [specSchemaReady, setSpecSchemaReady] = useState(false);
  const [specificationDefinitions, setSpecificationDefinitions] = useState([]);
  const [specificationValues, setSpecificationValues] = useState({});
  const [additionalSpecs, setAdditionalSpecs] = useState([]);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [customers, setCustomers] = useState([]);
  const [customerPagination, setCustomerPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });

  // Performance Analytics (Phase 4.6.6) + legacy report state
  const [reportPreset, setReportPreset] = useState('last_30_days');
  const [reportFromDate, setReportFromDate] = useState('');
  const [reportToDate, setReportToDate] = useState('');
  const [reportSort, setReportSort] = useState('date-desc');
  const [reportPage, setReportPage] = useState(1);
  const [reportRefreshKey, setReportRefreshKey] = useState(0);
  const [sellerAnalytics, setSellerAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  const [historyRows, setHistoryRows] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [customerPage, setCustomerPage] = useState(1);
  const [customerStatus, setCustomerStatus] = useState('');
  const [customerFromDate, setCustomerFromDate] = useState('');
  const [customerToDate, setCustomerToDate] = useState('');
  const [customerSort, setCustomerSort] = useState('latest');
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerError, setCustomerError] = useState('');
  const [customerRefreshKey, setCustomerRefreshKey] = useState(0);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerHistory, setCustomerHistory] = useState(null);
  const [customerHistoryPage, setCustomerHistoryPage] = useState(1);
  const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false);
  const [customerHistoryError, setCustomerHistoryError] = useState('');
  const [customerHistoryRefreshKey, setCustomerHistoryRefreshKey] = useState(0);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [customerDetailLoading, setCustomerDetailLoading] = useState(false);
  const [customerDetailError, setCustomerDetailError] = useState('');
  const [customerDetailRefreshKey, setCustomerDetailRefreshKey] = useState(0);
  const [customerHistorySearch, setCustomerHistorySearch] = useState('');
  const [customerHistoryStatus, setCustomerHistoryStatus] = useState('');
  const [customerHistoryFromDate, setCustomerHistoryFromDate] = useState('');
  const [customerHistoryToDate, setCustomerHistoryToDate] = useState('');
  const [customerHistorySort, setCustomerHistorySort] = useState('latest');
  const [customerSegments, setCustomerSegments] = useState(null);
  const [customerSegmentsLoading, setCustomerSegmentsLoading] = useState(false);
  const [customerSegmentsError, setCustomerSegmentsError] = useState('');
  const [customerSegmentsRefreshKey, setCustomerSegmentsRefreshKey] = useState(0);
  const [customerProductPatterns, setCustomerProductPatterns] = useState(null);
  const [customerProductPatternsLoading, setCustomerProductPatternsLoading] = useState(false);
  const [customerProductPatternsError, setCustomerProductPatternsError] = useState('');
  const [customerProductPatternsRefreshKey, setCustomerProductPatternsRefreshKey] = useState(0);
  const [customerDetailTab, setCustomerDetailTab] = useState('history');

  // CRM (Phase 4.7.4)
  const [crmOverview, setCrmOverview] = useState(null);
  const [crmOverviewLoading, setCrmOverviewLoading] = useState(false);
  const [crmOverviewError, setCrmOverviewError] = useState('');
  const [crmOverviewRefreshKey, setCrmOverviewRefreshKey] = useState(0);
  const [crmTab, setCrmTab] = useState('overview');

  // Customer Insights (Phase 4.7.2)
  const [insightsPreset, setInsightsPreset] = useState('last_30_days');
  const [insightsFromDate, setInsightsFromDate] = useState('');
  const [insightsToDate, setInsightsToDate] = useState('');
  const [insightsRefreshKey, setInsightsRefreshKey] = useState(0);
  const [deliverySummary, setDeliverySummary] = useState(null);
  const [deliveryRows, setDeliveryRows] = useState([]);
  const [deliveryPagination, setDeliveryPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('');
  const [deliveryProductFilter, setDeliveryProductFilter] = useState('');
  const [deliveryFromDate, setDeliveryFromDate] = useState('');
  const [deliveryToDate, setDeliveryToDate] = useState('');
  const [deliverySort, setDeliverySort] = useState('date-desc');
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliveryError, setDeliveryError] = useState('');
  const [deliveryRefreshKey, setDeliveryRefreshKey] = useState(0);
  const [selectedDeliveryOrderId, setSelectedDeliveryOrderId] = useState(null);
  const [deliveryDetails, setDeliveryDetails] = useState(null);
  const [deliveryDetailsLoading, setDeliveryDetailsLoading] = useState(false);
  const [deliveryDetailsError, setDeliveryDetailsError] = useState('');
  const [deliveryDetailsRefreshKey, setDeliveryDetailsRefreshKey] = useState(0);
  const [deliveryForm, setDeliveryForm] = useState({
    deliveryStatus: 'pending', deliveryPartner: '', deliveryPersonName: '', deliveryPhone: '',
    trackingId: '', estimatedDelivery: '', deliveryNotes: '', failureReason: '',
  });
  const [deliverySaving, setDeliverySaving] = useState(false);
  const [deliveryNotice, setDeliveryNotice] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productImages, setProductImages] = useState([]);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [imageValidationError, setImageValidationError] = useState('');
  const [imageDragActive, setImageDragActive] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState(null);
  const imagePreviewUrls = useRef(new Set());
  const [productCategoryFilter, setProductCategoryFilter] = useState('');
  const [productSubcategoryFilter, setProductSubcategoryFilter] = useState('');
  const [productBrandFilter, setProductBrandFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState('');
  const [productStockFilter, setProductStockFilter] = useState('');
  const [productSort, setProductSort] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [addProductStep, setAddProductStep] = useState(1);
  const [addProductShortDescription, setAddProductShortDescription] = useState('');
  const [productForm, setProductForm] = useState({
    name: '', categoryId: '', subcategoryId: '', brandId: '', sku: '', price: '', mrp: '', minimumOrderQuantity: '1', stock: '0', unit: '', description: '',
  });
  const [profileForm, setProfileForm] = useState({
    userName: '', businessName: '', phone: '', gstNumber: '', businessAddress: '',
  });
  const [inventoryDrafts, setInventoryDrafts] = useState({});
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('');
  const [inventoryStockFilter, setInventoryStockFilter] = useState('');
  const [inventorySort, setInventorySort] = useState('name-asc');
  const [inventoryCurrentPage, setInventoryCurrentPage] = useState(1);
  const [inventoryPageSize] = useState(10);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState('');
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0);
  const [selectedInventoryProduct, setSelectedInventoryProduct] = useState(null);
  const [stockAdjustment, setStockAdjustment] = useState({ productId: null, type: 'set', quantity: '', reason: '', reference: '' });
  const [stockAdjustmentOpen, setStockAdjustmentOpen] = useState(false);
  const [stockHistory, setStockHistory] = useState([]);
  const [stockHistoryLoading, setStockHistoryLoading] = useState(false);
  const [stockHistoryPagination, setStockHistoryPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  const [dashboardPeriod, setDashboardPeriod] = useState('daily');
  const [dashboardMetric, setDashboardMetric] = useState('sales');
  const [selectedDashboardOrder, setSelectedDashboardOrder] = useState(null);

  // Orders State
  const [orderRows, setOrderRows] = useState([]);
  const [orderPagination, setOrderPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [orderPage, setOrderPage] = useState(1);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [orderFromDate, setOrderFromDate] = useState('');
  const [orderToDate, setOrderToDate] = useState('');
  const [orderSort, setOrderSort] = useState('date-desc');
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderRefreshKey, setOrderRefreshKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orderToOpenId, setOrderToOpenId] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [orderDetailsLoading, setOrderDetailsLoading] = useState(false);
  const [orderDetailsError, setOrderDetailsError] = useState('');
  const [orderDetailsRefreshKey, setOrderDetailsRefreshKey] = useState(0);
  const [orderStatusUpdating, setOrderStatusUpdating] = useState(false);
  const orderDetailsPreviousStatus = useRef('');
  const [orderNotice, setOrderNotice] = useState({ type: '', message: '' });
  const [orderSummary, setOrderSummary] = useState(null);
  const [orderSummaryLoading, setOrderSummaryLoading] = useState(false);
  const [orderSummaryError, setOrderSummaryError] = useState('');

  // Payments State
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [paymentRows, setPaymentRows] = useState([]);
  const [paymentPagination, setPaymentPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [paymentFromDate, setPaymentFromDate] = useState('');
  const [paymentToDate, setPaymentToDate] = useState('');
  const [paymentSort, setPaymentSort] = useState('date-desc');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentTxnSearch, setPaymentTxnSearch] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentRefreshKey, setPaymentRefreshKey] = useState(0);

  // Payouts State
  const [payoutRows, setPayoutRows] = useState([]);
  const [payoutPagination, setPayoutPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [payoutPage, setPayoutPage] = useState(1);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutError, setPayoutError] = useState('');
  const [payoutRefreshKey, setPayoutRefreshKey] = useState(0);

  useEffect(() => () => {
    for (const previewUrl of imagePreviewUrls.current) URL.revokeObjectURL(previewUrl);
    imagePreviewUrls.current.clear();
  }, []);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(''), 3000);
  }

  function revokeImagePreview(previewUrl) {
    if (!previewUrl || !imagePreviewUrls.current.has(previewUrl)) return;
    URL.revokeObjectURL(previewUrl);
    imagePreviewUrls.current.delete(previewUrl);
  }

  function clearProductImages() {
    for (const image of productImages) {
      if (image.kind === 'file') revokeImagePreview(image.previewUrl);
    }
    setProductImages([]);
    setImageValidationError('');
    setImageUploadProgress(null);
  }

  async function addProductImageFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const duplicateKey = (file) => `${file.name.toLowerCase()}|${file.size}|${file.lastModified}`;
    const existingKeys = new Set(productImages
      .filter((image) => image.kind === 'file')
      .map((image) => duplicateKey(image.file)));
    const accepted = [];
    const errors = [];

    for (const file of files) {
      if (productImages.length + accepted.length >= 8) {
        errors.push('A product can have up to eight images.');
        break;
      }
      const key = duplicateKey(file);
      if (existingKeys.has(key) || accepted.some((image) => duplicateKey(image.file) === key)) {
        errors.push(`${file.name}: this image is already selected.`);
        continue;
      }
      const validationError = await validateProductImageFile(file);
      if (validationError) {
        errors.push(`${file.name}: ${validationError}`);
        continue;
      }
      accepted.push({ file, id: `${Date.now()}-${accepted.length}-${file.name}` });
    }

    if (accepted.length) {
      const newImages = accepted.map((image) => {
        const previewUrl = URL.createObjectURL(image.file);
        imagePreviewUrls.current.add(previewUrl);
        return { ...image, kind: 'file', previewUrl };
      });
      setProductImages((current) => [...current, ...newImages]);
    }
    setImageValidationError(errors.join(' '));
  }

  async function loadSellerData() {
    setInventoryLoading(true);
    setInventoryError('');
    try {
      const [seller, productsData, ordersData, inventoryData, analyticsData, categoriesData] = await Promise.all([
        api('/api/seller/profile'),
        api('/api/seller/products'),
        api('/api/seller/orders'),
        api('/api/seller/inventory'),
        api('/api/seller/analytics'),
        api('/api/categories')
      ]);
      if (!seller || typeof seller !== 'object' || Array.isArray(seller)) {
        throw new Error('The seller service returned an invalid profile response.');
      }
      for (const [path, value] of [
        ['/api/seller/products', productsData],
        ['/api/seller/orders', ordersData],
        ['/api/seller/inventory', inventoryData],
        ['/api/categories', categoriesData],
      ]) {
        if (!Array.isArray(value)) throw new Error(`The seller service returned an invalid list for ${path}.`);
      }
      if (ordersData.some((order) => !order || typeof order !== 'object'
          || order.orderId === undefined || !Number.isFinite(Number(order.amount)))) {
        throw new Error('The seller service returned invalid seller order records.');
      }
      if (!analyticsData || typeof analyticsData !== 'object' || Array.isArray(analyticsData)
          || !analyticsData.summary || typeof analyticsData.summary !== 'object'
          || !analyticsData.payouts || typeof analyticsData.payouts !== 'object'
          || !Array.isArray(analyticsData.daily)) {
        throw new Error('The seller service returned an invalid analytics response.');
      }
      for (const key of ['weekly', 'monthly', 'yearly']) {
        if (analyticsData[key] !== undefined && !Array.isArray(analyticsData[key])) {
          throw new Error(`The seller service returned an invalid ${key} trend.`);
        }
      }
      if (analyticsData.comparison !== undefined
          && (!analyticsData.comparison || typeof analyticsData.comparison !== 'object' || Array.isArray(analyticsData.comparison))) {
        throw new Error('The seller service returned an invalid sales comparison.');
      }
      setProfile(seller);
      setProfileForm({
        userName: seller.userName || '',
        businessName: seller.businessName || '',
        phone: seller.phone || '',
        gstNumber: seller.gstNumber || '',
        businessAddress: seller.businessAddress || '',
      });
      setProducts(productsData);
      setOrders(ordersData);
      setInventory(inventoryData);
      setAnalytics(analyticsData);
      setCategories(categoriesData);
      setInventoryDrafts(Object.fromEntries(inventoryData.map((item) => [item.productId, String(item.availableQuantity)])));
    } catch (error) {
      setInventoryError(error.message || 'Failed to load inventory data.');
      throw error;
    } finally {
      setInventoryLoading(false);
    }

    // Delivery summary (optional — gracefully skipped if unavailable)
    try {
      const deliverySummaryData = await api('/api/seller/deliveries/summary');
      setDeliverySummary(deliverySummaryData || {});
    } catch (_) {
      setDeliverySummary(null);
    }

    // Payment summary (optional — gracefully skipped if unavailable)
    try {
      const paymentSummaryData = await api('/api/seller/payments/summary');
      setPaymentSummary(paymentSummaryData || {});
    } catch (_) {
      setPaymentSummary(null);
    }

    // Recent deliveries for dashboard activity (optional)
    try {
      const deliveryData = await api('/api/seller/deliveries?page=1&pageSize=5');
      if (deliveryData && Array.isArray(deliveryData.deliveries)) {
        setDeliveryRows(deliveryData.deliveries);
      }
    } catch (_) {
      // Deliveries table may not exist — dashboard will show honest unavailable state
    }

    // Recent payments for dashboard activity (optional)
    try {
      const paymentData = await api('/api/seller/payments?page=1&pageSize=5');
      if (paymentData && Array.isArray(paymentData.payments)) {
        setPaymentRows(paymentData.payments);
      }
    } catch (_) {
      // Payments table may not exist — dashboard will show honest unavailable state
    }

    try {
      const brandRows = await api('/api/brands');
      if (Array.isArray(brandRows)) {
        setBrands(brandRows);
        setFilterSchemaReady(true);
      }
    } catch (error) {
      if (error.code === 'SCHEMA_NOT_MIGRATED' || error.status === 503) {
        setBrands([]);
        setFilterSchemaReady(false);
      } else {
        throw error;
      }
    }

    try {
      const pricing = await api('/api/product-pricing');
      setPricingSchemaReady(Boolean(pricing?.schemaReady));
    } catch {
      setPricingSchemaReady(false);
    }

    try {
      const specSchema = await api('/api/product-specifications-schema');
      setSpecSchemaReady(Boolean(specSchema?.schemaReady));
    } catch {
      setSpecSchemaReady(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api('/api/auth/me')
      .then(() => loadSellerData())
      .then(() => {
        if (active) setLoadError('');
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [navigate]);

  useEffect(() => {
    if (location.pathname === '/seller') {
      navigate('/seller/dashboard', { replace: true });
      return;
    }
    if (sellerRoutePages[location.pathname]) setPage(routePage);
  }, [location.pathname, navigate, routePage]);

  useEffect(() => {
    if (page !== 'Customers') return undefined;
    let active = true;
    const params = new URLSearchParams({
      page: String(customerPage),
      pageSize: '10',
      search: query.trim(),
      sort: customerSort,
    });
    if (customerStatus) params.set('status', customerStatus);
    if (customerFromDate) params.set('fromDate', customerFromDate);
    if (customerToDate) params.set('toDate', customerToDate);
    setCustomerLoading(true);
    setCustomerError('');
    api(`/api/seller/customers?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setCustomers(data.customers);
        setCustomerPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCustomerError(error.message);
      })
      .finally(() => {
        if (active) setCustomerLoading(false);
      });
    return () => { active = false; };
  }, [page, customerPage, customerStatus, customerFromDate, customerToDate, customerSort, query, customerRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers' || !selectedCustomerId) {
      setCustomerHistory(null);
      return undefined;
    }
    let active = true;
    const params = new URLSearchParams({
      page: String(customerHistoryPage),
      pageSize: '10',
    });
    if (customerHistorySearch) params.set('search', customerHistorySearch);
    if (customerHistoryStatus) params.set('status', customerHistoryStatus);
    if (customerHistoryFromDate) params.set('fromDate', customerHistoryFromDate);
    if (customerHistoryToDate) params.set('toDate', customerHistoryToDate);
    if (customerHistorySort) params.set('sort', customerHistorySort);
    setCustomerHistoryLoading(true);
    setCustomerHistoryError('');
    api(`/api/seller/customers/${selectedCustomerId}/orders?${params.toString()}`)
      .then((data) => {
        if (active) setCustomerHistory(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCustomerHistoryError(error.message);
      })
      .finally(() => {
        if (active) setCustomerHistoryLoading(false);
      });
    return () => { active = false; };
  }, [page, selectedCustomerId, customerHistoryPage, customerHistorySearch, customerHistoryStatus, customerHistoryFromDate, customerHistoryToDate, customerHistorySort, customerHistoryRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers') {
      setCustomerSegments(null);
      return undefined;
    }
    let active = true;
    const params = new URLSearchParams({});
    setCustomerSegmentsLoading(true);
    setCustomerSegmentsError('');
    api(`/api/seller/customers/segments?${params.toString()}`)
      .then((data) => {
        if (active) setCustomerSegments(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCustomerSegmentsError(error.message);
      })
      .finally(() => {
        if (active) setCustomerSegmentsLoading(false);
      });
    return () => { active = false; };
  }, [page, customerSegmentsRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers' || crmTab !== 'overview') {
      setCrmOverview(null);
      return undefined;
    }
    let active = true;
    setCrmOverviewLoading(true);
    setCrmOverviewError('');
    api('/api/seller/customers/insights')
      .then((data) => {
        if (active) setCrmOverview(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCrmOverviewError(error.message);
      })
      .finally(() => {
        if (active) setCrmOverviewLoading(false);
      });
    return () => { active = false; };
  }, [page, crmTab, crmOverviewRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers' || crmTab !== 'insights') {
      return undefined;
    }
    let active = true;
    const params = new URLSearchParams({});
    if (insightsPreset && insightsPreset !== 'custom') params.set('preset', insightsPreset);
    if (insightsPreset === 'custom' && insightsFromDate) params.set('fromDate', insightsFromDate);
    if (insightsPreset === 'custom' && insightsToDate) params.set('toDate', insightsToDate);
    setCrmOverviewLoading(true);
    setCrmOverviewError('');
    api(`/api/seller/customers/insights?${params.toString()}`)
      .then((data) => {
        if (active) setCrmOverview(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCrmOverviewError(error.message);
      })
      .finally(() => {
        if (active) setCrmOverviewLoading(false);
      });
    return () => { active = false; };
  }, [page, crmTab, insightsPreset, insightsFromDate, insightsToDate, insightsRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers' || !selectedCustomerId || customerDetailTab !== 'patterns') {
      setCustomerProductPatterns(null);
      return undefined;
    }
    let active = true;
    const params = new URLSearchParams({
      page: '1',
      pageSize: '50',
    });
    setCustomerProductPatternsLoading(true);
    setCustomerProductPatternsError('');
    api(`/api/seller/customers/${selectedCustomerId}/product-patterns?${params.toString()}`)
      .then((data) => {
        if (active) setCustomerProductPatterns(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setCustomerProductPatternsError(error.message);
      })
      .finally(() => {
        if (active) setCustomerProductPatternsLoading(false);
      });
    return () => { active = false; };
  }, [page, selectedCustomerId, customerDetailTab, customerProductPatternsRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Customers' || !selectedCustomerId) {
      setCustomerDetail(null);
      return undefined;
    }
    let active = true;
    setCustomerDetailLoading(true);
    setCustomerDetailError('');
    api(`/api/seller/customers/${selectedCustomerId}`)
      .then((data) => {
        if (!active) return;
        if (data && data.customer) setCustomerDetail(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        if (error.status === 404) {
          setCustomerDetailError('This customer is not linked to your products.');
          setCustomerDetail(null);
          return;
        }
        setCustomerDetailError(error.message);
      })
      .finally(() => {
        if (active) setCustomerDetailLoading(false);
      });
    return () => { active = false; };
  }, [page, selectedCustomerId, customerDetailRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Delivery') return undefined;
    let active = true;
    const params = new URLSearchParams({
      page: String(deliveryPage),
      pageSize: '10',
    });
    if (query.trim()) params.set('orderId', query.trim());
    if (deliveryProductFilter.trim()) params.set('product', deliveryProductFilter.trim());
    if (deliveryStatusFilter) params.set('status', deliveryStatusFilter);
    if (deliveryFromDate) params.set('fromDate', deliveryFromDate);
    if (deliveryToDate) params.set('toDate', deliveryToDate);
    if (deliverySort) params.set('sort', deliverySort);
    setDeliveryLoading(true);
    setDeliveryError('');
    Promise.all([
      api('/api/seller/deliveries/summary'),
      api(`/api/seller/deliveries?${params.toString()}`),
    ])
      .then(([summary, data]) => {
        if (!active) return;
        setDeliverySummary(summary);
        setDeliveryRows(data.deliveries);
        setDeliveryPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setDeliveryError(error.message);
      })
      .finally(() => {
        if (active) setDeliveryLoading(false);
      });
    return () => { active = false; };
  }, [page, deliveryPage, deliveryStatusFilter, deliveryProductFilter, deliveryFromDate, deliveryToDate, deliverySort, query, deliveryRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Delivery' || !selectedDeliveryOrderId) {
      setDeliveryDetails(null);
      return undefined;
    }
    let active = true;
    setDeliveryDetailsLoading(true);
    setDeliveryDetailsError('');
    api(`/api/seller/deliveries/${selectedDeliveryOrderId}`)
      .then((data) => {
        if (!active) return;
        setDeliveryDetails(data);
        setDeliveryForm({
          deliveryStatus: data.deliveryStatus || 'pending',
          deliveryPartner: data.deliveryPartner || '',
          deliveryPersonName: data.deliveryPersonName || '',
          deliveryPhone: data.deliveryPhone || '',
          trackingId: data.trackingId || '',
          estimatedDelivery: data.estimatedDelivery ? new Date(data.estimatedDelivery).toISOString().slice(0, 10) : '',
          deliveryNotes: data.deliveryNotes || '',
          failureReason: data.failureReason || '',
        });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setDeliveryDetailsError(error.message);
      })
      .finally(() => {
        if (active) setDeliveryDetailsLoading(false);
      });
    return () => { active = false; };
  }, [page, selectedDeliveryOrderId, deliveryDetailsRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Orders') return undefined;
    let active = true;
    const params = new URLSearchParams({
      page: String(orderPage),
      pageSize: '10',
    });
    if (query.trim()) params.set('search', query.trim());
    if (orderStatusFilter) params.set('status', orderStatusFilter);
    if (orderFromDate) params.set('fromDate', orderFromDate);
    if (orderToDate) params.set('toDate', orderToDate);
    if (orderSort) params.set('sort', orderSort);
    setOrderLoading(true);
    setOrderError('');
    api(`/api/seller/orders/items?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setOrderRows(data.items);
        setOrderPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setOrderError(error.message);
      })
      .finally(() => {
        if (active) setOrderLoading(false);
      });
    return () => { active = false; };
  }, [page, orderPage, orderStatusFilter, orderFromDate, orderToDate, orderSort, query, orderRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Orders' || !selectedOrderId) {
      setOrderDetails(null);
      return undefined;
    }
    let active = true;
    setOrderDetailsLoading(true);
    setOrderDetailsError('');
    api(`/api/seller/orders/${selectedOrderId}`)
      .then((data) => {
        if (!active) return;
        setOrderDetails(data);
        orderDetailsPreviousStatus.current = data?.status || '';
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setOrderDetailsError(error.message);
      })
      .finally(() => {
        if (active) setOrderDetailsLoading(false);
      });
    return () => { active = false; };
  }, [page, selectedOrderId, orderDetailsRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Dashboard') return undefined;
    let active = true;
    setOrderSummaryLoading(true);
    setOrderSummaryError('');
    api('/api/seller/orders/summary')
      .then((data) => {
        if (!active) return;
        setOrderSummary(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setOrderSummaryError(error.message);
      })
      .finally(() => {
        if (active) setOrderSummaryLoading(false);
      });
    return () => { active = false; };
  }, [page, navigate]);

  useEffect(() => {
    if (page !== 'Payouts') return undefined;
    let active = true;
    setPaymentLoading(true);
    setPaymentError('');
    const params = new URLSearchParams({
      page: String(paymentPage),
      pageSize: '10',
    });
    if (paymentSearch.trim()) params.set('orderId', paymentSearch.trim());
    if (paymentTxnSearch.trim()) params.set('transactionId', paymentTxnSearch.trim());
    if (paymentStatusFilter) params.set('status', paymentStatusFilter);
    if (paymentMethodFilter) params.set('method', paymentMethodFilter);
    if (paymentFromDate) params.set('fromDate', paymentFromDate);
    if (paymentToDate) params.set('toDate', paymentToDate);
    if (paymentSort) params.set('sort', paymentSort);
    api(`/api/seller/payments?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setPaymentRows(data.payments);
        setPaymentPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setPaymentError(error.message);
      })
      .finally(() => {
        if (active) setPaymentLoading(false);
      });
    return () => { active = false; };
  }, [page, paymentPage, paymentSearch, paymentTxnSearch, paymentStatusFilter, paymentMethodFilter, paymentFromDate, paymentToDate, paymentSort, navigate]);

  useEffect(() => {
    if (page !== 'Payouts' && page !== 'Analytics' && page !== 'Sales & Earnings') return undefined;
    let active = true;
    api('/api/seller/payments/summary')
      .then((data) => {
        if (!active) return;
        setPaymentSummary(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status !== 401 && error.status !== 403) {
          setPaymentError(error.message);
        }
      });
    return () => { active = false; };
  }, [page, navigate]);

  useEffect(() => {
    if (page !== 'Payouts') return undefined;
    let active = true;
    setPayoutLoading(true);
    setPayoutError('');
    const params = new URLSearchParams({
      page: String(payoutPage),
      pageSize: '10',
    });
    if (payoutStatusFilter) params.set('status', payoutStatusFilter);
    api(`/api/seller/payouts?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setPayoutRows(data.payouts);
        setPayoutPagination(data.pagination);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setPayoutError(error.message);
      })
      .finally(() => {
        if (active) setPayoutLoading(false);
      });
    return () => { active = false; };
  }, [page, payoutPage, payoutStatusFilter, navigate]);

  useEffect(() => {
    if (page !== 'Analytics' && page !== 'Sales & Earnings') return undefined;
    let active = true;
    const params = new URLSearchParams();
    if (reportPreset && reportPreset !== 'custom') params.set('preset', reportPreset);
    if (reportPreset === 'custom' && reportFromDate) params.set('fromDate', reportFromDate);
    if (reportPreset === 'custom' && reportToDate) params.set('toDate', reportToDate);
    setAnalyticsLoading(true);
    setAnalyticsError('');
    api(`/api/seller/analytics?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setSellerAnalytics(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setAnalyticsError(error.message);
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => { active = false; };
  }, [page, reportPreset, reportFromDate, reportToDate, reportRefreshKey, navigate]);

  useEffect(() => {
    if (page !== 'Analytics' && page !== 'Sales & Earnings') return undefined;
    let active = true;
    const params = new URLSearchParams({
      page: String(reportPage),
      pageSize: '10',
      sort: reportSort,
    });
    const toIso = (d) => d.toISOString().slice(0, 10);
    const today = new Date();
    const utcToday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    let fromDate = '';
    let toDate = '';
    if (reportPreset === 'custom') {
      fromDate = reportFromDate;
      toDate = reportToDate;
    } else if (reportPreset === 'today') {
      fromDate = toIso(utcToday); toDate = fromDate;
    } else if (reportPreset === 'last_7_days') {
      const from = new Date(utcToday); from.setUTCDate(from.getUTCDate() - 6);
      fromDate = toIso(from); toDate = toIso(utcToday);
    } else if (reportPreset === 'last_30_days') {
      const from = new Date(utcToday); from.setUTCDate(from.getUTCDate() - 29);
      fromDate = toIso(from); toDate = toIso(utcToday);
    } else if (reportPreset === 'this_month') {
      fromDate = toIso(new Date(Date.UTC(utcToday.getUTCFullYear(), utcToday.getUTCMonth(), 1)));
      toDate = toIso(utcToday);
    } else if (reportPreset === 'previous_month') {
      fromDate = toIso(new Date(Date.UTC(utcToday.getUTCFullYear(), utcToday.getUTCMonth() - 1, 1)));
      toDate = toIso(new Date(Date.UTC(utcToday.getUTCFullYear(), utcToday.getUTCMonth(), 0)));
    } else if (reportPreset === 'last_90_days') {
      const from = new Date(utcToday); from.setUTCDate(from.getUTCDate() - 89);
      fromDate = toIso(from); toDate = toIso(utcToday);
    } else if (reportPreset === 'all') {
      fromDate = ''; toDate = '';
    }
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    setHistoryLoading(true);
    setHistoryError('');
    api(`/api/seller/orders/items?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setHistoryRows(Array.isArray(data?.items) ? data.items : []);
        setHistoryPagination(data?.pagination || { page: 1, pageSize: 10, total: 0, totalPages: 0 });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 403) {
          navigate('/seller/login', { replace: true });
          return;
        }
        setHistoryError(error.message);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => { active = false; };
  }, [page, reportPreset, reportFromDate, reportToDate, reportSort, reportPage, reportRefreshKey, navigate]);

  function go(next, orderId) {
    setPage(next);
    setDrawer(false);
    setQuery('');
    setOrderToOpenId(orderId || null);
    if (next === 'Customers') {
      setCustomerPage(1);
      setCustomerStatus('');
      setCustomerFromDate('');
      setCustomerToDate('');
      setCustomerSort('latest');
      setSelectedCustomerId(null);
      setCustomerHistoryPage(1);
    }
    const route = sellerPageRoutes[next];
    if (route && route !== location.pathname) navigate(route);
  }

  useEffect(() => {
    if (page !== 'Orders' || !orderToOpenId) return;
    const orderId = orderToOpenId;
    setOrderToOpenId(null);
    setSelectedOrderId(orderId);
  }, [page, orderToOpenId]);

  async function refreshData() {
    try {
      await loadSellerData();
      setLoadError('');
    } catch (error) {
      setLoadError(error.message);
    }
  }

  async function loadSubcategories(categoryId) {
    if (!categoryId) {
      setSubcategories([]);
      return;
    }
    try {
      const rows = await api(`/api/subcategories?categoryId=${encodeURIComponent(categoryId)}`);
      setSubcategories(Array.isArray(rows) ? rows : []);
    } catch {
      setSubcategories([]);
    }
  }

  async function loadSpecificationDefinitions(categoryId, existingSpecifications = []) {
    if (!categoryId) {
      setSpecificationDefinitions([]);
      setSpecificationValues({});
      setAdditionalSpecs([]);
      return;
    }
    try {
      const data = await api(`/api/specification-definitions?categoryId=${encodeURIComponent(categoryId)}`);
      const definitions = Array.isArray(data?.definitions) ? data.definitions : [];
      setSpecificationDefinitions(definitions);
      setSpecSchemaReady(Boolean(data?.persistable));
      const byKey = new Map((existingSpecifications || []).map((item) => [item.key, item]));
      const values = {};
      for (const definition of definitions) {
        values[definition.key] = byKey.get(definition.key)?.value || '';
      }
      setSpecificationValues(values);
      const definitionKeys = new Set(definitions.map((definition) => definition.key));
      setAdditionalSpecs((existingSpecifications || [])
        .filter((item) => !definitionKeys.has(item.key))
        .map((item) => ({ key: item.key, label: item.label || item.key, value: item.value || '' })));
    } catch {
      setSpecificationDefinitions([]);
      setSpecificationValues({});
      setAdditionalSpecs([]);
      setSpecSchemaReady(false);
    }
  }

  function generateSuggestedSku(name = '', categoryId = '') {
    const cat = categories.find((c) => String(c.id) === String(categoryId));
    const prefix = (cat?.slug || cat?.name || 'prd')
      .replace(/[^a-z0-9]+/gi, '')
      .slice(0, 4)
      .toUpperCase() || 'PRD';
    const namePart = String(name || '')
      .replace(/[^a-z0-9]+/gi, '')
      .slice(0, 3)
      .toUpperCase();
    const suffix = String(Date.now()).slice(-4);
    return [prefix, namePart, suffix].filter(Boolean).join('-');
  }

  function handleCategoryChange(value) {
    setProductForm((current) => {
      const next = { ...current, categoryId: value, subcategoryId: '', brandId: '' };
      if (!editingId && !String(current.sku || '').trim()) {
        next.sku = generateSuggestedSku(current.name, value);
      }
      return next;
    });
    setSpecificationValues({});
    setAdditionalSpecs([]);
    void loadSubcategories(value);
    void loadSpecificationDefinitions(value, []);
  }

  function startProductEdit(product) {
    for (const image of productImages) {
      if (image.kind === 'file') revokeImagePreview(image.previewUrl);
    }
    setEditingId(product.id);
    setProductForm({
      name: product.name || '',
      categoryId: String(product.categoryId || ''),
      subcategoryId: String(product.subcategoryId || ''),
      brandId: String(product.brandId || ''),
      sku: product.sku || '',
      price: String(product.price ?? ''),
      mrp: product.mrp != null ? String(product.mrp) : '',
      minimumOrderQuantity: String(product.minimumOrderQuantity ?? 1),
      stock: String(product.stock ?? 0),
      unit: product.unit || '',
      description: product.description || '',
    });
    setAddProductShortDescription('');
    setAddProductStep(1);
    void loadSubcategories(String(product.categoryId || ''));
    void loadSpecificationDefinitions(String(product.categoryId || ''), product.specifications || []);
    const imageUrls = product.imageUrls || (product.image ? [product.image] : []);
    setProductImages(imageUrls.map((url, index) => ({ kind: 'url', id: `url-${index}-${url}`, url })));
    setImageValidationError('');
    setImageUrlDraft('');
    setSelectedProduct(null);
    setPage('Add Product');
    setDrawer(false);
    setQuery('');
  }

  function addProductImage() {
    const value = imageUrlDraft.trim();
    if (!value) {
      notify('Enter an image URL first.');
      return;
    }
    if (value.length > 500) {
      notify('Image URLs must be at most 500 characters.');
      return;
    }

    let imageUrl;
    try {
      imageUrl = new URL(value);
      if (!['http:', 'https:'].includes(imageUrl.protocol)) throw new Error('Unsupported image URL protocol.');
    } catch {
      notify('Images must use a valid HTTP or HTTPS URL.');
      return;
    }

    if (productImages.length >= 8) {
      notify('A product can have up to eight images.');
      return;
    }
    if (productImages.some((image) => image.kind === 'url' && image.url === imageUrl.toString())) {
      notify('That image URL is already in the product gallery.');
      return;
    }
    setProductImages((current) => [...current, {
      kind: 'url',
      id: `url-${Date.now()}-${imageUrl.toString()}`,
      url: imageUrl.toString(),
    }]);
    setImageValidationError('');
    setImageUrlDraft('');
  }

  function removeProductImage(index) {
    const image = productImages[index];
    if (image?.kind === 'file') revokeImagePreview(image.previewUrl);
    setProductImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
  }

  function makePrimaryProductImage(index) {
    setProductImages((current) => {
      const reordered = [...current];
      const [primaryImage] = reordered.splice(index, 1);
      return primaryImage ? [primaryImage, ...reordered] : current;
    });
  }

  function uploadProductImageFiles(productId, files) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));
      request.open('POST', `/api/seller/products/${productId}/images`);
      request.withCredentials = true;
      request.timeout = 120000;
      request.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          setImageUploadProgress(Math.round((event.loaded / event.total) * 100));
        }
      });
      request.addEventListener('load', () => {
        let data;
        try {
          data = JSON.parse(request.responseText);
        } catch {
          reject(new Error('The image service returned an invalid response.'));
          return;
        }
        if (request.status < 200 || request.status >= 300) {
          reject(new Error(data?.error || `Image upload failed (HTTP ${request.status}).`));
          return;
        }
        if (!Array.isArray(data?.uploadedImageUrls) || data.uploadedImageUrls.length !== files.length) {
          reject(new Error('The image service returned an invalid upload result.'));
          return;
        }
        resolve(data.uploadedImageUrls);
      });
      request.addEventListener('error', () => reject(new Error('Network error while uploading product images.')));
      request.addEventListener('timeout', () => reject(new Error('Product image upload timed out.')));
      request.send(formData);
    });
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (productImages.length > 8) {
      notify('A product can have up to eight images.');
      return;
    }
    const imageUrls = productImages.filter((image) => image.kind === 'url').map((image) => image.url);
    if (imageUrls.some((value) => {
      if (/^\/api\/product-images\/\d+\/[0-9a-f-]+\.(?:jpg|jpeg|png|webp)$/i.test(value)) return false;
      try {
        return !['http:', 'https:'].includes(new URL(value).protocol);
      } catch {
        return true;
      }
    })) {
      notify('Images must use valid HTTP or HTTPS URLs.');
      return;
    }
    const payload = {
      name: productForm.name.trim(),
      categoryId: Number(productForm.categoryId),
      sku: productForm.sku.trim(),
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      unit: productForm.unit.trim(),
      description: productForm.description.trim(),
      images: imageUrls,
    };
    if (productForm.brandId) payload.brandId = Number(productForm.brandId);
    if (productForm.subcategoryId) {
      const subcategory = subcategories.find((item) => String(item.id) === String(productForm.subcategoryId));
      if (!subcategory) {
        notify('Choose a subcategory that belongs to the selected category.');
        return;
      }
      payload.subcategoryId = Number(productForm.subcategoryId);
    }
    if (pricingSchemaReady) {
      const mrpValue = productForm.mrp.trim() === '' ? null : Number(productForm.mrp);
      if (mrpValue !== null) {
        if (!Number.isFinite(mrpValue) || mrpValue <= 0) {
          notify('MRP must be a positive number.');
          return;
        }
        if (mrpValue < Number(productForm.price)) {
          notify('Selling price cannot exceed MRP.');
          return;
        }
      }
      payload.mrp = mrpValue;
    }
    const minimumOrderQuantity = Number(productForm.minimumOrderQuantity);
    if (!Number.isInteger(minimumOrderQuantity) || minimumOrderQuantity < 1) {
      notify('MOQ must be a positive whole number.');
      return;
    }
    payload.minimumOrderQuantity = minimumOrderQuantity;
    const specifications = [];
    for (const definition of specificationDefinitions) {
      const value = String(specificationValues[definition.key] ?? '').trim();
      if (value) {
        specifications.push({ key: definition.key, label: definition.label, value, unit: definition.unit || undefined, valueType: definition.valueType });
      }
    }
    for (const extra of additionalSpecs) {
      const key = String(extra.key || '').trim();
      const value = String(extra.value || '').trim();
      if (key && value) {
        if (!/^[a-z0-9_]{1,64}$/.test(key)) {
          notify('Additional specification keys must be 1-64 lowercase letters, numbers or underscores.');
          return;
        }
        specifications.push({ key, label: String(extra.label || '').trim() || key, value, valueType: 'text' });
      }
    }
    if (specifications.length) {
      const missing = specificationDefinitions.find((definition) => definition.required && !String(specificationValues[definition.key] ?? '').trim());
      if (missing) {
        notify(`${missing.label} is required for this category.`);
        return;
      }
      if (!specSchemaReady) {
        notify('Specifications cannot be saved until the database migration is applied.');
        return;
      }
      payload.specifications = specifications;
    }
    const validCategory = Number.isInteger(payload.categoryId) && payload.categoryId > 0;
    if (!payload.name || !validCategory
        || !Number.isFinite(payload.price) || payload.price <= 0
        || !Number.isInteger(payload.stock) || payload.stock < 0 || !payload.unit) {
      notify('Enter a product name, active category, positive price, non-negative whole-number stock, and unit.');
      return;
    }
    setSaving(true);
    setImageUploadProgress(null);
    try {
      let productId = editingId;
      if (productId) {
        await api(`/api/seller/products/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        const created = await api('/api/seller/products', { method: 'POST', body: JSON.stringify(payload) });
        if (!created?.id) throw new Error('The product service did not return the saved product ID.');
        productId = created.id;
        setEditingId(productId);
      }

      const pendingImages = productImages.filter((image) => image.kind === 'file');
      if (pendingImages.length) {
        const uploadedUrls = await uploadProductImageFiles(productId, pendingImages.map((image) => image.file));
        let uploadedIndex = 0;
        const savedImages = productImages.map((image) => {
          if (image.kind !== 'file') return image;
          revokeImagePreview(image.previewUrl);
          return {
            kind: 'url',
            id: `uploaded-${uploadedUrls[uploadedIndex]}`,
            url: uploadedUrls[uploadedIndex++],
          };
        });
        setProductImages(savedImages);
        await api(`/api/seller/products/${productId}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...payload, images: savedImages.map((image) => image.url) }),
        });
      }

      notify(editingId ? 'Product updated and sent for review if approval is required.' : 'Product saved as pending approval.');
      setEditingId(null);
      setProductForm({ name: '', categoryId: '', subcategoryId: '', brandId: '', sku: '', price: '', mrp: '', minimumOrderQuantity: '1', stock: '0', unit: '', description: '' });
      setAddProductShortDescription('');
      setAddProductStep(1);
      setSpecificationDefinitions([]);
      setSpecificationValues({});
      setAdditionalSpecs([]);
      for (const image of productImages) {
        if (image.kind === 'file') revokeImagePreview(image.previewUrl);
      }
      setProductImages([]);
      setImageUrlDraft('');
      setImageValidationError('');
      await refreshData();
      go('Products');
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
      setImageUploadProgress(null);
    }
  }

  async function changeProductStatus(product) {
    const status = product.status === 'approved' ? 'inactive' : 'pending';
    try {
      await api(`/api/seller/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshData();
      notify(status === 'inactive' ? 'Product deactivated.' : 'Product submitted for approval.');
    } catch (error) {
      notify(error.message);
    }
  }

  async function deactivateProduct(product) {
    if (!window.confirm(`Deactivate "${product.name}"? This keeps the record for order history.`)) return;
    try {
      await api(`/api/seller/products/${product.id}`, { method: 'DELETE' });
      await refreshData();
      notify('Product deactivated; its database record was retained.');
    } catch (error) {
      notify(error.message);
    }
  }

  async function saveInventory(productId) {
    const availableQuantity = Number(inventoryDrafts[productId]);
    if (!Number.isInteger(availableQuantity) || availableQuantity < 0) {
      notify('Available stock must be a non-negative whole number.');
      return;
    }
    try {
      await api(`/api/seller/inventory/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ availableQuantity }),
      });
      await refreshData();
      notify('Inventory quantity updated.');
    } catch (error) {
      notify(error.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await api('/api/seller/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      setProfile((current) => ({ ...current, ...updated }));
      notify('Seller profile updated.');
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      navigate('/login');
    } catch (error) {
      notify(error.message);
    }
  }


  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const filtered = products.filter((item) => {
      const textMatches = !normalizedQuery
        || `${item.name || ''} ${item.sku || ''} ${item.category || ''} ${item.brand || ''}`.toLowerCase().includes(normalizedQuery);
      const categoryMatches = !productCategoryFilter || String(item.categoryId) === productCategoryFilter;
      const subcategoryMatches = !productSubcategoryFilter || String(item.subcategoryId) === productSubcategoryFilter;
      const brandMatches = !productBrandFilter || String(item.brandId) === productBrandFilter;
      const statusMatches = !productStatusFilter || String(item.status || '').toLowerCase() === productStatusFilter;
      const stock = Number(item.availableQuantity ?? item.stock);
      const stockMatches = !productStockFilter
        || productStockFilter === 'available' && Number.isFinite(stock) && stock > 0
        || productStockFilter === 'out-of-stock' && Number.isFinite(stock) && stock <= 0;
      return textMatches && categoryMatches && subcategoryMatches && brandMatches && statusMatches && stockMatches;
    });

    if (productSort === 'price-low') filtered.sort((first, second) => Number(first.price) - Number(second.price));
    if (productSort === 'price-high') filtered.sort((first, second) => Number(second.price) - Number(first.price));
    return filtered;
  }, [products, query, productCategoryFilter, productSubcategoryFilter, productBrandFilter, productStatusFilter, productStockFilter, productSort]);

  const filteredSubcategories = useMemo(() => {
    if (!productCategoryFilter) return subcategories;
    return subcategories.filter((item) => String(item.categoryId) === productCategoryFilter);
  }, [subcategories, productCategoryFilter]);
  const productPageSize = 10;
  const productPageCount = Math.max(1, Math.ceil(filteredProducts.length / productPageSize));
  const visibleProducts = filteredProducts.slice(
    (Math.min(productPage, productPageCount) - 1) * productPageSize,
    Math.min(productPage, productPageCount) * productPageSize,
  );
  const groupedOrders = useMemo(() => {
    const ordersById = new Map();
    for (const line of orders) {
      if (line?.orderId === undefined || line?.orderId === null) continue;
      const key = String(line.orderId);
      let order = ordersById.get(key);
      if (!order) {
        order = {
          orderId: line.orderId,
          customer: line.customer || 'Customer',
          createdAt: line.createdAt || null,
          status: line.status || 'unknown',
          deliveryStatus: line.deliveryStatus || '',
          paymentStatus: line.paymentStatus || 'pending',
          amount: 0,
          quantity: 0,
          lines: [],
        };
        ordersById.set(key, order);
      }
      order.amount += Number(line.amount) || 0;
      order.quantity += Number(line.quantity) || 0;
      order.deliveryStatus ||= line.deliveryStatus || '';
      order.paymentStatus ||= line.paymentStatus || 'pending';
      order.lines.push(line);
    }
    return [...ordersById.values()].sort((first, second) => (
      (Date.parse(second.createdAt || '') || 0) - (Date.parse(first.createdAt || '') || 0)
    ));
  }, [orders]);
  const productSalesById = useMemo(() => {
    const metrics = new Map();
    for (const line of orders) {
      if (line?.productId === undefined || line?.productId === null) continue;
      if (String(line.status).toLowerCase() === 'cancelled') continue;
      const key = String(line.productId);
      let metric = metrics.get(key);
      if (!metric) {
        metric = { revenue: 0, quantity: 0, orderIds: new Set() };
        metrics.set(key, metric);
      }
      metric.revenue += Number(line.amount) || 0;
      metric.quantity += Number(line.quantity) || 0;
      metric.orderIds.add(String(line.orderId));
    }
    return metrics;
  }, [orders]);
  const categorySales = useMemo(() => {
    const metrics = new Map();
    for (const line of orders) {
      if (!line?.category || String(line.status).toLowerCase() === 'cancelled') continue;
      let metric = metrics.get(line.category);
      if (!metric) {
        metric = { name: line.category, revenue: 0, orderIds: new Set() };
        metrics.set(line.category, metric);
      }
      metric.revenue += Number(line.amount) || 0;
      metric.orderIds.add(String(line.orderId));
    }
    return [...metrics.values()].sort((first, second) => second.revenue - first.revenue);
  }, [orders]);
  const inventoryCategories = useMemo(() => {
    const cats = new Map();
    inventory.forEach((item) => {
      if (item.categoryId && item.category) {
        cats.set(String(item.categoryId), item.category);
      }
    });
    return Array.from(cats.entries()).map(([id, name]) => ({ id, name }));
  }, [inventory]);
  const filteredInventory = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    return inventory.filter((item) => {
      const textMatches = !q || `${item.name || ''} ${item.sku || ''} ${item.category || ''}`.toLowerCase().includes(q);
      const categoryMatches = !inventoryCategoryFilter || String(item.categoryId) === inventoryCategoryFilter;
      const available = Number(item.availableQuantity) || 0;
      const alert = Number(item.lowStockAlert) || 10;
      let stockMatches = true;
      if (inventoryStockFilter === 'in-stock') stockMatches = available > alert;
      else if (inventoryStockFilter === 'low-stock') stockMatches = available > 0 && available <= alert;
      else if (inventoryStockFilter === 'out-of-stock') stockMatches = available <= 0;
      return textMatches && categoryMatches && stockMatches;
    }).sort((a, b) => {
      if (inventorySort === 'name-asc') return (a.name || '').localeCompare(b.name || '');
      if (inventorySort === 'name-desc') return (b.name || '').localeCompare(a.name || '');
      if (inventorySort === 'stock-asc') return (Number(a.availableQuantity) || 0) - (Number(b.availableQuantity) || 0);
      if (inventorySort === 'stock-desc') return (Number(b.availableQuantity) || 0) - (Number(a.availableQuantity) || 0);
      if (inventorySort === 'updated-desc') return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
      if (inventorySort === 'updated-asc') return new Date(a.updatedAt || 0) - new Date(b.updatedAt || 0);
      return 0;
    });
  }, [inventory, inventorySearch, inventoryCategoryFilter, inventoryStockFilter, inventorySort]);
  const totalStock = inventory.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
  const availableStock = inventory.reduce((sum, item) => sum + (Number(item.availableQuantity) || 0), 0);
  const reservedStock = inventory.reduce((sum, item) => sum + (Number(item.reservedQuantity) || 0), 0);
  const lowStock = inventory.filter((item) => {
    const available = Number(item.availableQuantity) || 0;
    return available > 0 && available <= (Number(item.lowStockAlert) || 0);
  }).length;
  const outOfStock = inventory.filter((item) => Number(item.availableQuantity) <= 0).length;

  function dashboard() {
    const summary = analytics?.summary || {};
    const payouts = analytics?.payouts || {};
    const activeProducts = products.filter((product) => ['approved', 'active'].includes(String(product.status).toLowerCase()));
    const pendingApprovals = products.filter((product) => ['pending', 'pending_approval'].includes(String(product.status).toLowerCase()));

    const os = orderSummary || {};
    const totalOrders = Number(os.totalOrders ?? summary.orderCount ?? 0);
    const newOrders = Number(os.pendingOrders ?? 0);
    const confirmedOrders = Number(os.confirmedOrders ?? 0);
    const processingOrders = Number(os.processingOrders ?? 0);
    const shippedOrders = Number(os.shippedOrders ?? 0);
    const deliveredOrders = Number(os.deliveredOrders ?? 0);
    const cancelledOrders = Number(os.cancelledOrders ?? 0);
    const revenue = Number(os.grossSales ?? summary.totalRevenue ?? summary.grossSales ?? 0);
    const processingPayout = Number(payouts.processingPayout || 0);
    const pendingPayout = Number(payouts.queuedPayout ?? Math.max(0, Number(payouts.pendingPayout || 0) - processingPayout));
    const periodData = {
      daily: analytics?.daily || [],
      weekly: analytics?.weekly || [],
      monthly: analytics?.monthly || [],
      yearly: analytics?.yearly || [],
    }[dashboardPeriod];
    const comparison = analytics?.comparison;
    const currentPeriodRevenue = Number(comparison?.currentRevenue);
    const previousPeriodRevenue = Number(comparison?.previousRevenue);
    const comparisonPercent = Number.isFinite(currentPeriodRevenue) && Number.isFinite(previousPeriodRevenue) && previousPeriodRevenue > 0
      ? ((currentPeriodRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100
      : null;
    const productRows = products.map((product) => {
      const metric = productSalesById.get(String(product.id));
      return {
        ...product,
        dashboardRevenue: metric?.revenue,
        dashboardQuantity: metric?.quantity || 0,
        dashboardOrders: metric?.orderIds.size ?? Number(product.orderCount || 0),
        dashboardAvailable: Number(product.availableQuantity ?? product.stock ?? 0),
      };
    });
    const bestSellingProducts = [...productRows]
      .sort((first, second) => second.dashboardQuantity - first.dashboardQuantity
        || second.dashboardOrders - first.dashboardOrders)
      .slice(0, 4);
    const lowPerformingProducts = [...productRows]
      .sort((first, second) => first.dashboardQuantity - second.dashboardQuantity
        || first.dashboardOrders - second.dashboardOrders)
      .slice(0, 4);
    const topCategories = categorySales.slice(0, 5);
    const maxCategoryRevenue = Math.max(1, ...topCategories.map((category) => category.revenue));
    const quickActions = [
      ['Add Product', Plus, () => { setEditingId(null); go('Add Product'); }],
      ['Manage Products', Package, () => go('Products')],
      ['View Orders', ShoppingCart, () => go('Orders')],
      ['Manage Inventory', Box, () => go('Inventory')],
      ['Manage Deliveries', Truck, () => go('Deliveries')],
      ['View Customers', Users, () => go('Customers')],
      ['View Analytics', Activity, () => go('Analytics')],
      ['View Payouts', Wallet, () => go('Payouts')],
      ['Business Profile', Building2, () => go('Business Profile')],
    ];
    const ds = deliverySummary || {};
    const ps = paymentSummary || {};
    const pendingDeliveries = Number(ds.pending || ds.processing || 0);
    const completedDeliveries = Number(ds.delivered || 0);
    const successfulPayments = Number(ps.successfulPayments || 0);
    const kpis = [
      ['Total revenue', money(revenue), 'Non-cancelled seller line items', DollarSign, ''],
      ['Total orders', totalOrders.toLocaleString(), 'Distinct seller orders', ShoppingCart, 'blue'],
      ['New orders', newOrders.toLocaleString(), 'Awaiting confirmation', Activity, 'orange'],
      ['Confirmed orders', confirmedOrders.toLocaleString(), 'Ready for processing', Check, 'blue'],
      ['Processing orders', processingOrders.toLocaleString(), 'Being prepared', RotateCcw, 'blue'],
      ['Shipped orders', shippedOrders.toLocaleString(), 'Dispatched to carrier', Truck, 'purple'],
      ['Delivered orders', deliveredOrders.toLocaleString(), 'Completed deliveries', Check, 'purple'],
      ['Cancelled orders', cancelledOrders.toLocaleString(), 'Seller orders cancelled', XCircle, 'orange'],
      ['Total products', products.length.toLocaleString(), 'All seller listings', Package, 'blue'],
      ['Active products', activeProducts.length.toLocaleString(), 'Approved listings', Check, ''],
      ['Pending approvals', pendingApprovals.length.toLocaleString(), 'Awaiting product review', ShieldCheck, 'orange'],
      ['Available inventory', availableStock.toLocaleString(), 'Units available to sell', Box, 'blue'],
      ['Low stock products', lowStock.toLocaleString(), 'Above zero, at or below alert', AlertTriangle, 'orange'],
      ['Out of stock products', outOfStock.toLocaleString(), 'No available units', AlertTriangle, 'orange'],
      ['Pending payouts', money(pendingPayout), 'Pending status only', Wallet, 'purple'],
      ['Pending deliveries', pendingDeliveries.toLocaleString(), 'Delivery status: pending', Truck, 'orange'],
      ['Completed deliveries', completedDeliveries.toLocaleString(), 'Delivery status: delivered', Check, 'green'],
      ['Customer payments', successfulPayments.toLocaleString(), 'Successful payments matched to your items', DollarSign, 'blue'],
    ];
    return <div className="sp-dashboard">
      <div className="sp-heading"><div><span className="sp-eyebrow">Seller workspace</span><h1>Welcome, {profile?.userName || 'Seller'}<span>.</span></h1><p>{`${profile?.businessName || 'Your business'} performance from seller-scoped marketplace records.`}</p></div><button className="sp-button primary" onClick={() => { setEditingId(null); go('Add Product'); }}><Plus size={15} /> Add product</button></div>

      <section className="sp-stats sp-dashboard-kpis" aria-label="Seller business metrics">
        {kpis.map(([label, value, note, Icon, tone]) => <Stat key={label} label={label} value={value} note={note} icon={Icon} tone={tone} />)}
      </section>

      <section className="sp-card sp-dashboard-card">
        <div className="sp-card-head sp-dashboard-chart-head">
          <div><h2>Recent activity</h2><p>Latest seller-scoped marketplace records across orders, deliveries and payments.</p></div>
        </div>
        <div className="sp-dashboard-grid sp-activity-grid">
          <section className="sp-card sp-activity-card">
            <div className="sp-card-head"><div><h3>Recent orders</h3><p>Seller item totals from database orders.</p></div><button className="sp-link" onClick={() => go('Orders')}>View all</button></div>
            {groupedOrders.length ? <div className="sp-scroll sp-dashboard-table"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Product</th><th>Qty</th><th>Seller amount</th><th>Payment</th><th>Delivery</th></tr></thead><tbody>{groupedOrders.slice(0, 5).map((order) => <tr key={order.orderId}>
              <td>#{order.orderId}</td><td>{order.customer}</td>
              <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
              <td>{order.lines[0]?.product || '—'}{order.lines.length > 1 ? ` +${order.lines.length - 1} more` : ''}</td>
              <td>{order.quantity.toLocaleString()}</td><td>{money(order.amount)}</td>
              <td><Badge value={order.paymentStatus || 'pending'} /></td>
              <td><Badge value={order.deliveryStatus || 'not recorded'} /></td>
            </tr>)}</tbody></table></div> : <EmptyState>No recent orders.</EmptyState>}
          </section>

          <section className="sp-card sp-activity-card">
            <div className="sp-card-head"><div><h3>Recent deliveries</h3><p>Delivery status for your seller orders.</p></div><button className="sp-link" onClick={() => go('Deliveries')}>View all</button></div>
            {deliveryRows && deliveryRows.length ? <div className="sp-scroll sp-dashboard-table"><table><thead><tr><th>Order</th><th>Product</th><th>Status</th><th>Partner</th><th>Updated</th></tr></thead><tbody>{deliveryRows.slice(0, 5).map((d) => <tr key={d.orderId || d.id}>
              <td>#{d.orderId || d.id}</td><td>{d.productName || '—'}</td>
              <td><Badge value={d.deliveryStatus || d.status || 'pending'} /></td>
              <td>{d.deliveryPartner || '—'}</td>
              <td>{d.updatedAt || d.createdAt ? new Date(d.updatedAt || d.createdAt).toLocaleDateString() : '—'}</td>
            </tr>)}</tbody></table></div> : <EmptyState>No recent deliveries available.</EmptyState>}
          </section>

          <section className="sp-card sp-activity-card">
            <div className="sp-card-head"><div><h3>Recent payments</h3><p>Customer payments matched to your items.</p></div><button className="sp-link" onClick={() => go('Payouts')}>View all</button></div>
            {paymentRows && paymentRows.length ? <div className="sp-scroll sp-dashboard-table"><table><thead><tr><th>Order</th><th>Status</th><th>Amount</th><th>Method</th><th>Date</th></tr></thead><tbody>{paymentRows.slice(0, 5).map((p) => <tr key={p.id || p.orderId}>
              <td>#{p.orderId || p.id}</td>
              <td><Badge value={p.paymentStatus || p.status || 'pending'} /></td>
              <td>{money(p.amount || 0)}</td>
              <td>{p.method || '—'}</td>
              <td>{p.createdAt || p.updatedAt ? new Date(p.createdAt || p.updatedAt).toLocaleDateString() : '—'}</td>
            </tr>)}</tbody></table></div> : <EmptyState>No recent payments available.</EmptyState>}
          </section>

          <section className="sp-card sp-activity-card">
            <div className="sp-card-head"><div><h3>Inventory movements</h3><p>Stock in, out and adjustment records.</p></div><button className="sp-link" onClick={() => go('Inventory')}>View all</button></div>
            <EmptyState>Inventory movement history requires the stock_movements table and is not available in the current schema.</EmptyState>
          </section>
        </div>
      </section>

      <section className="sp-card sp-dashboard-card">
        <div className="sp-card-head sp-dashboard-chart-head">
          <div><h2>Sales & order trends</h2><p>Seller order records · daily, weekly, monthly and yearly views</p></div>
          <div className="sp-dashboard-chart-controls">
            <div className="sp-dashboard-toggle" role="group" aria-label="Trend metric">
              <button type="button" className={dashboardMetric === 'sales' ? 'selected' : ''} aria-pressed={dashboardMetric === 'sales'} onClick={() => setDashboardMetric('sales')}>Revenue</button>
              <button type="button" className={dashboardMetric === 'orders' ? 'selected' : ''} aria-pressed={dashboardMetric === 'orders'} onClick={() => setDashboardMetric('orders')}>Orders</button>
            </div>
            <div className="sp-dashboard-toggle" role="group" aria-label="Trend period">
              {['daily', 'weekly', 'monthly', 'yearly'].map((period) => <button key={period} type="button" className={dashboardPeriod === period ? 'selected' : ''} aria-pressed={dashboardPeriod === period} onClick={() => setDashboardPeriod(period)}>{period[0].toUpperCase() + period.slice(1)}</button>)}
            </div>
          </div>
        </div>
        <SellerTrendChart data={periodData} metric={dashboardMetric} period={dashboardPeriod} />
        <div className="sp-dashboard-comparison">
          <div><span>Last 30 days</span><strong>{comparison ? money(currentPeriodRevenue) : 'Unavailable'}</strong></div>
          <div><span>Previous 30 days</span><strong>{comparison ? money(previousPeriodRevenue) : 'Unavailable'}</strong></div>
          <div><span>Revenue change</span><strong className={comparisonPercent !== null && comparisonPercent >= 0 ? 'positive' : 'negative'}>{comparisonPercent === null ? 'No prior-period baseline' : `${comparisonPercent >= 0 ? '+' : ''}${comparisonPercent.toFixed(1)}%`}</strong></div>
        </div>
      </section>

      <div className="sp-dashboard-grid">
        <section className="sp-card">
          <div className="sp-card-head"><div><h2>Recent orders</h2><p>Seller item totals from database orders.</p></div><button className="sp-link" onClick={() => go('Orders')}>View all orders</button></div>
          {groupedOrders.length ? <div className="sp-scroll sp-dashboard-table"><table>
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Product</th><th>Qty</th><th>Seller amount</th><th>Payment</th><th>Delivery</th><th>Details</th></tr></thead>
            <tbody>{groupedOrders.slice(0, 5).map((order) => <tr key={order.orderId}>
              <td>#{order.orderId}</td><td>{order.customer}</td>
              <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
              <td>{order.lines[0]?.product || '—'}{order.lines.length > 1 ? ` +${order.lines.length - 1} more` : ''}</td>
              <td>{order.quantity.toLocaleString()}</td><td>{money(order.amount)}</td>
              <td><Badge value={order.paymentStatus || 'pending'} /></td>
              <td><Badge value={order.deliveryStatus || 'not recorded'} /></td>
              <td><button className="sp-text-button" onClick={() => setSelectedDashboardOrder(order)}>Details</button></td>
            </tr>)}</tbody>
          </table></div> : <EmptyState>No seller orders are available yet.</EmptyState>}
        </section>

        <section className="sp-card">
          <div className="sp-card-head"><div><h2>Category sales</h2><p>Non-cancelled seller line revenue by product category</p></div></div>
          {topCategories.length ? <div className="sp-dashboard-category-list">{topCategories.map((category) => <div className="sp-dashboard-category" key={category.name}>
            <div><strong>{category.name}</strong><span>{money(category.revenue)}</span></div>
            <div className="sp-dashboard-progress" role="img" aria-label={`${category.name}: ${money(category.revenue)}`}><span style={{ width: `${Math.max(3, (category.revenue / maxCategoryRevenue) * 100)}%` }} /></div>
          </div>)}</div> : <EmptyState>Category sales are unavailable until seller order items include their category.</EmptyState>}
        </section>
      </div>

      <div className="sp-dashboard-grid">
        <section className="sp-card">
          <div className="sp-card-head"><div><h2>Product performance</h2><p>Ranked by seller units sold and recorded line revenue.</p></div><button className="sp-link" onClick={() => go('Products')}>View all products</button></div>
          <h3 className="sp-dashboard-subheading">Best-selling products</h3>
          {bestSellingProducts.length ? bestSellingProducts.map((product, index) => <div className="sp-rank" key={`best-${product.id}`}>
            <span>{String(index + 1).padStart(2, '0')}</span><div><strong>{product.name}</strong><small>{product.dashboardQuantity.toLocaleString()} units · {product.dashboardOrders.toLocaleString()} orders · <Badge value={product.status || 'unknown'} /></small></div>
            <b>{product.dashboardRevenue === undefined ? 'Revenue unavailable' : money(product.dashboardRevenue)}</b>
          </div>) : <EmptyState>No seller products are available.</EmptyState>}
          <h3 className="sp-dashboard-subheading sp-dashboard-subheading-spaced">Low-performing products</h3>
          {lowPerformingProducts.length ? lowPerformingProducts.map((product) => <div className="sp-rank" key={`low-${product.id}`}>
            <span><AlertTriangle size={14} /></span><div><strong>{product.name}</strong><small>{product.dashboardQuantity.toLocaleString()} units sold · {product.dashboardAvailable.toLocaleString()} available · {displayStatus(product.status || 'unknown')}</small></div>
            <b>{product.dashboardRevenue === undefined ? 'Revenue unavailable' : money(product.dashboardRevenue)}</b>
          </div>) : <EmptyState>No products are available for performance analysis.</EmptyState>}
          <p className="sp-dashboard-footnote">Product view tracking is not available in the existing schema or API.</p>
        </section>

        <div className="sp-dashboard-stack">
          <section className="sp-card">
            <div className="sp-card-head"><div><h2>Inventory summary</h2><p>Current seller stock records</p></div><button className="sp-link" onClick={() => go('Inventory')}>Manage inventory</button></div>
            <div className="sp-health"><span>Total stock</span><strong>{totalStock.toLocaleString()} units</strong></div>
            <div className="sp-health"><span>Available</span><strong>{availableStock.toLocaleString()} units</strong></div>
            <div className="sp-health"><span>Reserved</span><strong>{reservedStock.toLocaleString()} units</strong></div>
            <div className="sp-health"><span>Low / out of stock</span><strong className={lowStock + outOfStock ? 'warn' : 'good'}>{lowStock} / {outOfStock}</strong></div>
          </section>
          <section className="sp-card">
            <div className="sp-card-head"><div><h2>Payout summary</h2><p>Values from seller payout records</p></div><button className="sp-link" onClick={() => go('Payouts')}>View payouts</button></div>
            <div className="sp-health"><span>Total recorded earnings</span><strong>{money(payouts.totalEarnings)}</strong></div>
            <div className="sp-health"><span>Pending</span><strong>{money(pendingPayout)}</strong></div>
            <div className="sp-health"><span>Processing</span><strong>{money(processingPayout)}</strong></div>
            <div className="sp-health"><span>Completed</span><strong>{money(payouts.paidPayout)}</strong></div>
            <p className="sp-dashboard-footnote">Available balance and platform commission are not represented in the existing payout model.</p>
          </section>
        </div>
      </div>

      <section className="sp-card sp-dashboard-card">
        <div className="sp-card-head"><div><h2>Quick actions</h2><p>Open your existing Seller Panel workflows</p></div></div>
        <div className="sp-dashboard-actions">{quickActions.map(([label, Icon, action]) => <button key={label} className="sp-dashboard-action" onClick={action}><span><Icon size={16} /></span><strong>{label}</strong><ChevronDown size={14} /></button>)}</div>
      </section>

      {selectedDashboardOrder && <div className="sp-backdrop" onClick={() => setSelectedDashboardOrder(null)}>
        <section className="sp-drawer sp-dashboard-order-drawer" role="dialog" aria-modal="true" aria-labelledby="seller-order-details-title" onClick={(event) => event.stopPropagation()}>
          <div className="sp-modal-head"><div><span className="sp-eyebrow">Seller order</span><h2 id="seller-order-details-title">Order #{selectedDashboardOrder.orderId}</h2></div><button aria-label="Close order details" onClick={() => setSelectedDashboardOrder(null)}><X size={18} /></button></div>
          <div className="sp-detail"><h3>Order summary</h3><div className="sp-detail-line"><span>Customer</span><b>{selectedDashboardOrder.customer}</b></div><div className="sp-detail-line"><span>Order date</span><b>{selectedDashboardOrder.createdAt ? new Date(selectedDashboardOrder.createdAt).toLocaleString() : '—'}</b></div><div className="sp-detail-line"><span>Order status</span><b>{displayStatus(selectedDashboardOrder.status)}</b></div><div className="sp-detail-line"><span>Delivery status</span><b>{displayStatus(selectedDashboardOrder.deliveryStatus || 'not recorded')}</b></div><div className="sp-detail-line"><span>Payment status</span><b>{displayStatus(selectedDashboardOrder.paymentStatus || 'pending')}</b></div><div className="sp-detail-line"><span>Seller item total</span><b>{money(selectedDashboardOrder.amount)}</b></div></div>
          <div className="sp-detail"><h3>Seller products in this order</h3>{selectedDashboardOrder.lines.map((line, index) => <div className="sp-detail-line" key={`${line.productId || line.product}-${index}`}><span>{line.product} × {Number(line.quantity || 0).toLocaleString()}</span><b>{money(line.amount)}</b></div>)}</div>
          <div className="sp-modal-actions"><button className="sp-button secondary" onClick={() => { setSelectedDashboardOrder(null); go('Orders'); }}>Open orders</button><button className="sp-button primary" onClick={() => setSelectedDashboardOrder(null)}>Close</button></div>
        </section>
      </div>}
    </div>;
  }

  function productsPage() {
    const productStatuses = [...new Set(products.map((item) => String(item.status || '').trim()).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second));
    return <>
      <div className="sp-heading"><div><span className="sp-eyebrow">Catalog management</span><h1>Products</h1><p>Manage your database-backed listings and their approval status.</p></div><button className="sp-button primary" onClick={() => { clearProductImages(); setEditingId(null); setAddProductStep(1); setAddProductShortDescription(''); setProductForm({ name: '', categoryId: '', subcategoryId: '', brandId: '', sku: '', price: '', mrp: '', minimumOrderQuantity: '1', stock: '0', unit: '', description: '' }); setSpecificationDefinitions([]); setSpecificationValues({}); setAdditionalSpecs([]); setImageUrlDraft(''); setImageValidationError(''); go('Add Product'); }}><Plus size={15} /> Add product</button></div>
      <div className="sp-toolbar sp-product-filters">
        <label className="sp-search"><Search size={16} /><input aria-label="Search products" placeholder="Search products or SKU..." value={query} onChange={(event) => { setQuery(event.target.value); setProductPage(1); }} /></label>
        <select aria-label="Filter products by category" value={productCategoryFilter} onChange={(event) => { setProductCategoryFilter(event.target.value); setProductSubcategoryFilter(''); setProductPage(1); }}><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}</select>
        <select aria-label="Filter products by subcategory" value={productSubcategoryFilter} disabled={!productCategoryFilter} onChange={(event) => { setProductSubcategoryFilter(event.target.value); setProductPage(1); }}><option value="">{productCategoryFilter ? 'All subcategories' : 'Select category first'}</option>{filteredSubcategories.map((subcategory) => <option key={subcategory.id} value={String(subcategory.id)}>{subcategory.name}</option>)}</select>
        <select aria-label="Filter products by brand" value={productBrandFilter} onChange={(event) => { setProductBrandFilter(event.target.value); setProductPage(1); }}><option value="">All brands</option>{brands.map((brand) => <option key={brand.id} value={String(brand.id)}>{brand.name}</option>)}</select>
        <select aria-label="Filter products by status" value={productStatusFilter} onChange={(event) => { setProductStatusFilter(event.target.value); setProductPage(1); }}><option value="">All statuses</option>{productStatuses.map((status) => <option key={status} value={status.toLowerCase()}>{displayStatus(status)}</option>)}</select>
        <select aria-label="Filter products by stock" value={productStockFilter} onChange={(event) => { setProductStockFilter(event.target.value); setProductPage(1); }}><option value="">All stock</option><option value="available">In stock</option><option value="out-of-stock">Out of stock</option></select>
        <select aria-label="Sort products by price" value={productSort} onChange={(event) => { setProductSort(event.target.value); setProductPage(1); }}><option value="">Recently added</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>
        <button className="sp-button secondary" onClick={refreshData}><Activity size={15} /> Refresh</button>
      </div>
      <section className="sp-card sp-table-wrap"><div className="sp-table-title"><h2>My products <span>{filteredProducts.length}</span></h2></div><div className="sp-scroll"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Orders</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {visibleProducts.map((item) => <tr key={item.id}><td><div className="sp-product">{item.image ? <img src={item.image} alt="" /> : <Package size={18} />}<strong>{item.name}</strong></div></td><td>{item.sku || '—'}</td><td>{item.category || categories.find((category) => String(category.id) === String(item.categoryId))?.name || '—'}</td><td><strong>{money(item.price)}</strong><small>per {item.unit || 'unit'}</small></td><td className={Number(item.availableQuantity ?? item.stock) <= 0 ? 'sp-low-stock' : ''}>{item.availableQuantity ?? item.stock ?? '—'}</td><td>{item.orderCount ?? '—'}</td><td><Badge value={item.status || 'unknown'} /></td><td><div className="sp-actions"><button title="View product details" aria-label={`View ${item.name} details`} onClick={() => setSelectedProduct(item)}><Eye size={14} /></button><button title="Edit product" aria-label={`Edit ${item.name}`} onClick={() => startProductEdit(item)}><Pencil size={14} /></button><button title={item.status === 'approved' ? 'Deactivate product' : 'Resubmit for approval'} aria-label={`${item.status === 'approved' ? 'Deactivate' : 'Resubmit'} ${item.name}`} onClick={() => changeProductStatus(item)}><ShieldCheck size={14} /></button><button title="Deactivate product" aria-label={`Deactivate ${item.name}`} onClick={() => deactivateProduct(item)}><XCircle size={14} /></button></div></td></tr>)}
        {!visibleProducts.length && <tr><td colSpan="8"><EmptyState>No products match these filters.</EmptyState></td></tr>}
      </tbody></table></div>
      {filteredProducts.length > 0 && <div className="sp-product-pagination"><span>Page {Math.min(productPage, productPageCount)} of {productPageCount}</span><div><button className="sp-button secondary" type="button" disabled={productPage <= 1} onClick={() => setProductPage((current) => Math.max(1, current - 1))}>Previous</button><button className="sp-button secondary" type="button" disabled={productPage >= productPageCount} onClick={() => setProductPage((current) => Math.min(productPageCount, current + 1))}>Next</button></div></div>}
      </section>
      {selectedProduct && <div className="sp-backdrop" onClick={() => setSelectedProduct(null)}>
        <section className="sp-drawer sp-product-details" role="dialog" aria-modal="true" aria-labelledby="seller-product-details-title" onClick={(event) => event.stopPropagation()}>
          <div className="sp-modal-head"><div><span className="sp-eyebrow">Product details</span><h2 id="seller-product-details-title">{selectedProduct.name}</h2></div><button aria-label="Close product details" onClick={() => setSelectedProduct(null)}><X size={18} /></button></div>
          <Badge value={selectedProduct.status || 'unknown'} />
          {(selectedProduct.rejectionReason || selectedProduct.rejection_reason) && <p className="sp-product-rejection"><strong>Review feedback:</strong> {selectedProduct.rejectionReason || selectedProduct.rejection_reason}</p>}
          {(selectedProduct.imageUrls?.length ? selectedProduct.imageUrls : selectedProduct.image ? [selectedProduct.image] : []).length > 0
            ? <div className="sp-product-gallery">{(selectedProduct.imageUrls?.length ? selectedProduct.imageUrls : [selectedProduct.image]).map((url, index) => <img key={`${url}-${index}`} src={url} alt={`${selectedProduct.name} image ${index + 1}`} />)}</div>
            : <EmptyState>No product images have been provided.</EmptyState>}
          <div className="sp-detail"><h3>Listing</h3><div className="sp-detail-line"><span>SKU</span><b>{selectedProduct.sku || '—'}</b></div><div className="sp-detail-line"><span>Category</span><b>{selectedProduct.category || '—'}</b></div><div className="sp-detail-line"><span>MRP</span><b>{selectedProduct.mrp != null && Number(selectedProduct.mrp) > 0 ? money(selectedProduct.mrp) : '—'}</b></div><div className="sp-detail-line"><span>Selling price</span><b>{money(selectedProduct.price)}</b></div><div className="sp-detail-line"><span>Discount</span><b>{selectedProduct.discountPercent ? `${selectedProduct.discountPercent}%` : '0%'}</b></div><div className="sp-detail-line"><span>MOQ</span><b>{Math.max(1, Number(selectedProduct.minimumOrderQuantity) || 1)}{selectedProduct.unit ? ` ${selectedProduct.unit}` : ''}</b></div><div className="sp-detail-line"><span>Stock</span><b>{selectedProduct.availableQuantity ?? selectedProduct.stock ?? '—'} {selectedProduct.unit || ''}</b></div><div className="sp-detail-line"><span>Order count</span><b>{selectedProduct.orderCount ?? '—'}</b></div>{selectedProduct.description && <p>{selectedProduct.description}</p>}</div>
          <div className="sp-detail"><h3>Specifications</h3>{selectedProduct.specifications?.length
            ? <table className="sp-product-spec-table"><thead><tr><th>Specification</th><th>Value</th></tr></thead><tbody>{selectedProduct.specifications.map((specification) => <tr key={specification.key}><td>{specification.label || specification.key}</td><td>{specification.value}{specification.unit ? ` ${specification.unit}` : ''}</td></tr>)}</tbody></table>
            : <p>No specifications were recorded for this product.</p>}</div>
          <div className="sp-modal-actions"><button className="sp-button secondary" onClick={() => startProductEdit(selectedProduct)}>Edit product</button><button className="sp-button primary" onClick={() => setSelectedProduct(null)}>Close</button></div>
        </section>
      </div>}
    </>;
  }

  function addProductPage() {
    const currentProduct = products.find((item) => String(item.id) === String(editingId));
    const mrpValue = Number(productForm.mrp);
    const sellingValue = Number(productForm.price);
    const discountPercent = mrpValue > 0 && sellingValue > 0 && mrpValue >= sellingValue
      ? Math.round((1 - sellingValue / mrpValue) * 100)
      : 0;
    const discountAmount = mrpValue > 0 && sellingValue > 0 && mrpValue >= sellingValue
      ? (mrpValue - sellingValue)
      : 0;
    const selectedCategory = categories.find((c) => String(c.id) === String(productForm.categoryId));
    const selectedSubcategory = subcategories.find((s) => String(s.id) === String(productForm.subcategoryId));
    const selectedBrand = brands.find((b) => String(b.id) === String(productForm.brandId));
    const steps = [
      { id: 1, label: 'Basic Information' },
      { id: 2, label: 'Pricing & Inventory' },
      { id: 3, label: 'Product Details & Images' },
      { id: 4, label: 'Review & Submit' },
    ];

    function validateStep(step) {
      if (step === 1) {
        if (!String(productForm.name || '').trim()) { notify('Product name is required.'); return false; }
        if (!String(productForm.categoryId || '').trim()) { notify('Please select an active category.'); return false; }
        if (String(productForm.subcategoryId || '') && !subcategories.some((s) => String(s.id) === String(productForm.subcategoryId))) {
          notify('Selected subcategory is not valid for this category.'); return false;
        }
        return true;
      }
      if (step === 2) {
        const price = Number(productForm.price);
        if (!Number.isFinite(price) || price <= 0) { notify('Selling price must be a positive number.'); return false; }
        if (pricingSchemaReady && String(productForm.mrp || '').trim() !== '') {
          const mrp = Number(productForm.mrp);
          if (!Number.isFinite(mrp) || mrp <= 0) { notify('MRP must be a positive number.'); return false; }
          if (price > mrp) { notify('Selling price cannot exceed MRP.'); return false; }
        }
        const moq = Number(productForm.minimumOrderQuantity);
        if (!Number.isInteger(moq) || moq < 1) { notify('MOQ must be at least 1 (whole number).'); return false; }
        const stock = Number(productForm.stock);
        if (!Number.isInteger(stock) || stock < 0) { notify('Stock quantity must be a non-negative integer.'); return false; }
        if (!String(productForm.unit || '').trim()) { notify('Unit is required.'); return false; }
        return true;
      }
      if (step === 3) {
        if (specSchemaReady) {
          const missing = specificationDefinitions.find((d) => d.required && !String(specificationValues[d.key] ?? '').trim());
          if (missing) { notify(`${missing.label} is required for this category.`); return false; }
        }
        if (String(productForm.description || '').length > 10000) { notify('Description is too long.'); return false; }
        return true;
      }
      return true;
    }

    function goToStep(next) {
      if (next > addProductStep) {
        for (let s = addProductStep; s < next; s += 1) {
          if (!validateStep(s)) return;
        }
      }
      setAddProductStep(Math.max(1, Math.min(4, next)));
    }

    async function submitProductFromReview(e) {
      e.preventDefault();
      for (let s = 1; s <= 3; s += 1) {
        if (!validateStep(s)) { setAddProductStep(s); return; }
      }
      // include short description in payload description if present (schema-safe, no fake fields)
      const short = String(addProductShortDescription || '').trim();
      const desc = String(productForm.description || '').trim();
      const combinedDescription = short
        ? (desc ? `${short}\n\n${desc}` : short)
        : desc;
      const previousDescription = productForm.description;
      setProductForm((current) => ({ ...current, description: combinedDescription }));
      // allow state flush in same tick by calling saveProduct with synthetic event using updated form via direct payload build is not available here,
      // so temporarily mutate ref-like via immediate save approach: override by passing event and ensuring payload reads current values.
      // Fallback: set and invoke save logic inline is complex; instead set and request save in microtask.
      Promise.resolve().then(() => {
        const form = document.getElementById('seller-add-product-form');
        if (form?.requestSubmit) form.requestSubmit();
        else saveProduct({ preventDefault: () => {} });
      });
      // restore local description field for UI continuity on validation failure paths
      setTimeout(() => setProductForm((current) => (current.description === combinedDescription ? { ...current, description: previousDescription } : current)), 0);
    }

    const filledSpecs = specificationDefinitions
      .map((d) => ({ ...d, value: String(specificationValues[d.key] ?? '').trim() }))
      .filter((d) => d.value);
    const extraSpecs = additionalSpecs.filter((s) => String(s.key || '').trim() && String(s.value || '').trim());

    return <>
      <div className="sp-heading">
        <div>
          <span className="sp-eyebrow">Catalog workflow</span>
          <h1>{editingId ? 'Edit product' : 'Add product'}</h1>
          <p>Complete all steps, review, then submit for admin approval. You can go back without losing entered information.</p>
        </div>
        <Badge value={currentProduct?.status || 'pending'} />
      </div>

      <section className="sp-card sp-add-product-wizard" aria-label="Add product wizard">
        <nav className="sp-wizard-progress" aria-label="Add product steps">
          {steps.map((step, idx) => {
            const state = addProductStep === step.id ? 'active' : addProductStep > step.id ? 'complete' : 'upcoming';
            return (
              <button key={step.id} type="button" className={`sp-wizard-step ${state}`} onClick={() => goToStep(step.id)} aria-current={addProductStep === step.id ? 'step' : undefined}>
                <span className="sp-wizard-step-index">{addProductStep > step.id ? <Check size={14} /> : step.id}</span>
                <span className="sp-wizard-step-label">{step.label}</span>
                {idx < steps.length - 1 && <span className="sp-wizard-connector" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <form id="seller-add-product-form" className="sp-product-form sp-wizard-form" onSubmit={saveProduct} noValidate>
          <p className="sp-product-schema-note">
            Real data only: active categories/subcategories/brands/spec definitions/images use existing APIs and schema. 
            {!filterSchemaReady && ' Subcategory and brand selection unavailable until database migration is applied.'}
            {!pricingSchemaReady && ' MRP is unavailable until pricing schema is ready; discount shown as 0%.'}
            {!specSchemaReady && ' Specifications are preview-only and cannot be saved until specification schema is applied.'}
            {' '}GST is not shown because it is not supported by the current product schema.
          </p>

          {addProductStep === 1 && (
            <div className="sp-wizard-panel">
              <h2>Step 1 — Basic Information</h2>
              <div className="sp-form-grid">
                <label>Product name<input required maxLength="200" value={productForm.name} onChange={(e) => {
                  const name = e.target.value;
                  setProductForm((current) => {
                    const next = { ...current, name };
                    if (!editingId && !String(current.sku || '').trim() && current.categoryId) next.sku = generateSuggestedSku(name, current.categoryId);
                    return next;
                  });
                }} placeholder="e.g. OPC 53 Grade Cement" /></label>
                <label>Category<select required value={productForm.categoryId} onChange={(e) => handleCategoryChange(e.target.value)}>
                  <option value="">Select active category</option>
                  {categories.filter((c) => String(c.status || 'active').toLowerCase() === 'active').map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                </select><small>Fetched from live categories API. Changing category resets dependent selections.</small></label>
                <label>Subcategory<select value={productForm.subcategoryId} disabled={!productForm.categoryId || !filterSchemaReady} onChange={(e) => setProductForm({ ...productForm, subcategoryId: e.target.value })}>
                  <option value="">{!filterSchemaReady ? 'Unavailable (migration pending)' : !productForm.categoryId ? 'Select category first' : subcategories.length ? 'Select subcategory' : 'No subcategories for this category'}</option>
                  {subcategories.map((s) => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
                </select><small>{filterSchemaReady ? 'Only subcategories belonging to the selected category are shown.' : 'Pending database migration.'}</small></label>
                <label>Brand<select value={productForm.brandId} disabled={!filterSchemaReady} onChange={(e) => setProductForm({ ...productForm, brandId: e.target.value })}>
                  <option value="">{!filterSchemaReady ? 'Unavailable (migration pending)' : brands.length ? 'Select brand' : 'No active brands available'}</option>
                  {brands.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                </select><small>{filterSchemaReady ? 'Active brands from database.' : 'Pending database migration.'}</small></label>
                <label>SKU<input maxLength="100" value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} placeholder="Auto-suggested, editable" />
                  <small>Auto-suggested from name/category (editable). Leave blank to keep unset.</small></label>
                <label className="sp-form-wide">Short description<textarea rows="2" maxLength="300" value={addProductShortDescription} onChange={(e) => setAddProductShortDescription(e.target.value)} placeholder="Brief summary for quick review (saved with description if provided)" />
                  <small>Optional. Stored with the product description to avoid unsupported schema fields.</small></label>
              </div>
              <div className="sp-form-actions sp-wizard-actions">
                <button className="sp-button secondary" type="button" onClick={() => go('Products')}>Cancel</button>
                <button className="sp-button primary" type="button" onClick={() => goToStep(2)}>Next: Pricing & Inventory</button>
              </div>
            </div>
          )}

          {addProductStep === 2 && (
            <div className="sp-wizard-panel">
              <h2>Step 2 — Pricing & Inventory</h2>
              <div className="sp-form-grid">
                <label>Selling price (₹)<input required type="number" min="0.01" max="999999999" step="0.01" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} /></label>
                <label>MRP (₹)<input type="number" min="0.01" max="999999999" step="0.01" disabled={!pricingSchemaReady} placeholder={pricingSchemaReady ? 'Maximum retail price' : 'Unavailable'} value={productForm.mrp} onChange={(e) => setProductForm({ ...productForm, mrp: e.target.value })} />
                  <small>{pricingSchemaReady ? 'Optional; must be ≥ selling price when provided.' : 'MRP field unavailable until database migration is applied.'}</small></label>
                <label>Discount (auto)<input value={discountPercent ? `${discountPercent}% (₹${discountAmount.toFixed(2)})` : '0%'} disabled readOnly aria-label="Calculated discount" />
                  <small>{pricingSchemaReady ? 'Calculated from valid MRP and selling price.' : 'Pricing schema not ready; discount unavailable.'}</small></label>
                <label>GST rate<input disabled readOnly value="Not available" aria-label="GST rate unavailable" />
                  <small>GST rate is not supported by the current database schema.</small></label>
                <label>MOQ (minimum order quantity)<input required type="number" min="1" max="2147483647" step="1" value={productForm.minimumOrderQuantity} onChange={(e) => setProductForm({ ...productForm, minimumOrderQuantity: e.target.value })} />
                  <small>Must be at least 1.</small></label>
                <label>Unit<input required maxLength="30" placeholder="bag, piece, tonne, kg..." value={productForm.unit} onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })} /></label>
                <label>Stock quantity<input required type="number" min="0" max="2147483647" step="1" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
                  <small>Non-negative integer. Integrated with existing inventory/product stock handling.</small></label>
              </div>
              <div className="sp-form-actions sp-wizard-actions">
                <button className="sp-button secondary" type="button" onClick={() => goToStep(1)}>Back</button>
                <button className="sp-button primary" type="button" onClick={() => goToStep(3)}>Next: Details & Images</button>
              </div>
            </div>
          )}

          {addProductStep === 3 && (
            <div className="sp-wizard-panel">
              <h2>Step 3 — Product Details & Images</h2>
              <div className="sp-form-grid">
                <div className="sp-form-wide sp-product-specifications">
                  <div><strong>Category-specific specifications</strong><small>{selectedCategory ? `For ${selectedCategory.name}` : 'Select a category in Step 1'}</small></div>
                  {!productForm.categoryId && <p>Select a category to load relevant specification fields.</p>}
                  {productForm.categoryId && !specificationDefinitions.length && <p>No specification definitions are configured for this category (or schema unavailable).</p>}
                  {specificationDefinitions.map((definition) => (
                    <label key={definition.key}>
                      {definition.label}{definition.required ? ' *' : ''}
                      {definition.valueType === 'number'
                        ? <input type="number" step="any" required={specSchemaReady && definition.required} value={specificationValues[definition.key] ?? ''} onChange={(e) => setSpecificationValues({ ...specificationValues, [definition.key]: e.target.value })} />
                        : <input type="text" maxLength="200" required={specSchemaReady && definition.required} value={specificationValues[definition.key] ?? ''} onChange={(e) => setSpecificationValues({ ...specificationValues, [definition.key]: e.target.value })} />}
                      {definition.unit && <small>Unit: {definition.unit}</small>}
                    </label>
                  ))}
                  {specSchemaReady && additionalSpecs.map((spec, index) => (
                    <div className="sp-additional-spec" key={`additional-spec-${index}`}>
                      <input aria-label="Additional specification key" placeholder="key (a-z0-9_)" maxLength="64" value={spec.key} onChange={(e) => setAdditionalSpecs((current) => current.map((item, i) => i === index ? { ...item, key: e.target.value } : item))} />
                      <input aria-label="Additional specification label" placeholder="label" maxLength="120" value={spec.label} onChange={(e) => setAdditionalSpecs((current) => current.map((item, i) => i === index ? { ...item, label: e.target.value } : item))} />
                      <input aria-label="Additional specification value" placeholder="value" maxLength="200" value={spec.value} onChange={(e) => setAdditionalSpecs((current) => current.map((item, i) => i === index ? { ...item, value: e.target.value } : item))} />
                      <button type="button" className="sp-button secondary" aria-label={`Remove additional specification ${index + 1}`} onClick={() => setAdditionalSpecs((current) => current.filter((_, i) => i !== index))}><XCircle size={14} /></button>
                    </div>
                  ))}
                  {specSchemaReady && <button type="button" className="sp-button secondary" onClick={() => setAdditionalSpecs((current) => [...current, { key: '', label: '', value: '' }])}><Plus size={14} /> Add specification</button>}
                  {!specSchemaReady && <p className="sp-image-error" role="status">Specification fields are preview-only and cannot be saved until the specification database schema is applied. Unsupported fields are not stored.</p>}
                </div>

                <div className="sp-form-wide sp-product-images">
                  <div><strong>Product images</strong><small>Up to eight images, 5 MB each. First image is primary. Existing upload/storage conventions used.</small></div>
                  <div className={`sp-image-dropzone ${imageDragActive ? 'active' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setImageDragActive(true); }}
                    onDragEnter={(e) => { e.preventDefault(); setImageDragActive(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setImageDragActive(false); }}
                    onDrop={(e) => { e.preventDefault(); setImageDragActive(false); void addProductImageFiles(e.dataTransfer.files); }}>
                    <ImagePlus size={22} />
                    <strong>Drop product images here</strong>
                    <small>JPG, JPEG, PNG, or WEBP (validated type/size/content)</small>
                    <label className="sp-button secondary sp-image-browse">Browse files
                      <input aria-label="Browse product image files" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple
                        onChange={(e) => { void addProductImageFiles(e.target.files); e.target.value = ''; }} />
                    </label>
                  </div>
                  <div className="sp-product-image-entry"><input aria-label="Hosted product image URL" type="url" maxLength="500" placeholder="https://example.com/product-image.jpg" value={imageUrlDraft} onChange={(e) => setImageUrlDraft(e.target.value)} /><button className="sp-button secondary" type="button" onClick={addProductImage}><ImagePlus size={15} /> Add URL</button></div>
                  <p>File uploads use existing local development storage outside public source folders. No fake image URLs are saved.</p>
                  {imageValidationError && <p className="sp-image-error" role="alert">{imageValidationError}</p>}
                  {imageUploadProgress !== null && <div className="sp-image-progress" role="status"><span>Uploading product images</span><progress max="100" value={imageUploadProgress} /><b>{imageUploadProgress}%</b></div>}
                  {productImages.length > 0 && <div className="sp-image-list">{productImages.map((image, index) => {
                    const preview = image.kind === 'file' ? image.previewUrl : image.url;
                    const label = image.kind === 'file' ? 'Selected image' : image.url.startsWith('/api/product-images/') ? 'Uploaded image' : 'Hosted image';
                    const detail = image.kind === 'file' ? image.file.name : image.url;
                    return <article className="sp-image-item" key={image.id}>
                      <img src={preview} alt={`Product image preview ${index + 1}`} onError={(e) => { e.currentTarget.hidden = true; }} />
                      <div><strong>{index === 0 ? `Primary image · ${label}` : `${label} ${index + 1}`}</strong><small title={detail}>{detail}</small></div>
                      <div className="sp-actions">{index > 0 && <button type="button" title="Make primary image" aria-label={`Make image ${index + 1} primary`} onClick={() => makePrimaryProductImage(index)}><ShieldCheck size={14} /></button>}<button type="button" title="Remove image" aria-label={`Remove image ${index + 1}`} onClick={() => removeProductImage(index)}><XCircle size={14} /></button></div>
                    </article>;
                  })}</div>}
                </div>

                <label className="sp-form-wide">Description<textarea rows="6" maxLength="10000" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} placeholder="Detailed product description, usage, quality notes..." />
                  <small>Clean, sensible length validation (max 10000 chars).</small></label>
              </div>
              <div className="sp-form-actions sp-wizard-actions">
                <button className="sp-button secondary" type="button" onClick={() => goToStep(2)}>Back</button>
                <button className="sp-button primary" type="button" onClick={() => goToStep(4)}>Next: Review & Submit</button>
              </div>
            </div>
          )}

          {addProductStep === 4 && (
            <div className="sp-wizard-panel">
              <h2>Step 4 — Review & Submit</h2>
              <div className="sp-review-grid">
                <section className="sp-review-card"><h3>Basic Information</h3>
                  <div className="sp-detail-line"><span>Name</span><b>{productForm.name || '—'}</b></div>
                  <div className="sp-detail-line"><span>Category</span><b>{selectedCategory?.name || '—'}</b></div>
                  <div className="sp-detail-line"><span>Subcategory</span><b>{filterSchemaReady ? (selectedSubcategory?.name || (productForm.subcategoryId ? 'Invalid selection' : '—')) : 'Unavailable (migration pending)'}</b></div>
                  <div className="sp-detail-line"><span>Brand</span><b>{filterSchemaReady ? (selectedBrand?.name || (productForm.brandId ? '—' : '—')) : 'Unavailable (migration pending)'}</b></div>
                  <div className="sp-detail-line"><span>SKU</span><b>{productForm.sku || '—'}</b></div>
                  <div className="sp-detail-line"><span>Short description</span><b>{addProductShortDescription || '—'}</b></div>
                </section>
                <section className="sp-review-card"><h3>Pricing & Inventory</h3>
                  <div className="sp-detail-line"><span>Selling price</span><b>{productForm.price ? money(productForm.price) : '—'}</b></div>
                  <div className="sp-detail-line"><span>MRP</span><b>{pricingSchemaReady ? (productForm.mrp ? money(productForm.mrp) : '—') : 'Unavailable'}</b></div>
                  <div className="sp-detail-line"><span>Discount</span><b>{discountPercent ? `${discountPercent}% (₹${discountAmount.toFixed(2)})` : '0%'}</b></div>
                  <div className="sp-detail-line"><span>GST rate</span><b>Not supported</b></div>
                  <div className="sp-detail-line"><span>MOQ</span><b>{productForm.minimumOrderQuantity || '—'} {productForm.unit || ''}</b></div>
                  <div className="sp-detail-line"><span>Stock quantity</span><b>{productForm.stock === '' ? '—' : productForm.stock} {productForm.unit || ''}</b></div>
                  <div className="sp-detail-line"><span>Unit</span><b>{productForm.unit || '—'}</b></div>
                </section>
                <section className="sp-review-card sp-review-wide"><h3>Specifications</h3>
                  {!productForm.categoryId ? <p>Select a category to review specifications.</p>
                    : !specSchemaReady ? <p>Specification persistence unavailable until schema migration is applied. No unsupported fields will be saved.</p>
                    : (filledSpecs.length || extraSpecs.length) ? <table className="sp-product-spec-table"><thead><tr><th>Specification</th><th>Value</th></tr></thead><tbody>
                        {filledSpecs.map((s) => <tr key={s.key}><td>{s.label}</td><td>{s.value}{s.unit ? ` ${s.unit}` : ''}</td></tr>)}
                        {extraSpecs.map((s, i) => <tr key={`extra-${i}`}><td>{s.label || s.key}</td><td>{s.value}</td></tr>)}
                      </tbody></table>
                    : <p>No specification values entered.</p>}
                </section>
                <section className="sp-review-card sp-review-wide"><h3>Images & Description</h3>
                  {productImages.length ? <div className="sp-product-gallery sp-review-gallery">{productImages.map((image, idx) => {
                    const src = image.kind === 'file' ? image.previewUrl : image.url;
                    return <figure key={image.id}><img src={src} alt={`Review image ${idx + 1}`} />{idx === 0 && <figcaption>Primary</figcaption>}</figure>;
                  })}</div> : <p>No images added.</p>}
                  <div className="sp-review-description"><strong>Description</strong><p>{String(productForm.description || '').trim() || '—'}</p></div>
                </section>
              </div>
              <p className="sp-product-schema-note">On submit: product is saved via existing seller product APIs{productImages.some((i) => i.kind === 'file') ? ', images uploaded via existing image API,' : ''} and status follows existing approval flow (pending/admin approval).</p>
              <div className="sp-form-actions sp-wizard-actions">
                <button className="sp-button secondary" type="button" onClick={() => goToStep(3)}>Back</button>
                <button className="sp-button secondary" type="button" onClick={() => goToStep(1)}>Edit from Step 1</button>
                <button className="sp-button primary" type="button" disabled={saving} onClick={submitProductFromReview}>{saving ? 'Saving…' : editingId ? 'Save & submit for review' : 'Submit for approval'}</button>
              </div>
            </div>
          )}
        </form>
      </section>
    </>;
  }

  function inventoryPage() {
    const totalProducts = inventory.length;
    const totalStock = inventory.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
    const totalAvailable = inventory.reduce((sum, item) => sum + (Number(item.availableQuantity) || 0), 0);
    const totalReserved = inventory.reduce((sum, item) => sum + (Number(item.reservedQuantity) || 0), 0);
    const lowStockItems = inventory.filter((item) => {
      const available = Number(item.availableQuantity) || 0;
      const alert = Number(item.lowStockAlert) || 10;
      return available > 0 && available <= alert;
    });
    const outOfStockItems = inventory.filter((item) => (Number(item.availableQuantity) || 0) <= 0);
    const activeProducts = products.filter((p) => ['approved', 'active'].includes(String(p.status).toLowerCase())).length;
    const pendingApprovalProducts = products.filter((p) => ['pending', 'pending_approval'].includes(String(p.status).toLowerCase())).length;

    const totalPages = Math.max(1, Math.ceil(filteredInventory.length / inventoryPageSize));
    const currentPage = Math.min(inventoryCurrentPage, totalPages);
    const paginatedInventory = filteredInventory.slice((currentPage - 1) * inventoryPageSize, currentPage * inventoryPageSize);

    const getStockStatus = (item) => {
      const available = Number(item.availableQuantity) || 0;
      const alert = Number(item.lowStockAlert) || 10;
      if (available <= 0) return { label: 'Out of Stock', tone: 'out-of-stock' };
      if (available <= alert) return { label: 'Low Stock', tone: 'low-stock' };
      return { label: 'In Stock', tone: 'in-stock' };
    };

    const openStockAdjustment = (item, type) => {
      setStockAdjustment({ productId: item.productId, type, quantity: '', reason: '', reference: '' });
      setSelectedInventoryProduct(item);
      setStockAdjustmentOpen(true);
    };

    const closeStockAdjustment = () => {
      setStockAdjustmentOpen(false);
      setSelectedInventoryProduct(null);
      setStockAdjustment({ productId: null, type: 'set', quantity: '', reason: '', reference: '' });
    };

    const handleStockAdjustmentSubmit = async (e) => {
      e.preventDefault();
      const { productId, type, quantity, reason, reference } = stockAdjustment;
      if (!productId) return;
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 0) {
        notify('Quantity must be a non-negative whole number.');
        return;
      }
      if (type === 'remove' && qty > (Number(selectedInventoryProduct?.availableQuantity) || 0)) {
        notify('Cannot remove more stock than available.');
        return;
      }
      if (!reason.trim()) {
        notify('Please provide a reason for the adjustment.');
        return;
      }
      if (!window.confirm(`Confirm ${type === 'add' ? 'adding' : type === 'remove' ? 'removing' : 'setting'} ${qty} units for "${selectedInventoryProduct.name}"?`)) {
        return;
      }
      try {
        let newAvailable = qty;
        if (type === 'add') {
          newAvailable = (Number(selectedInventoryProduct.availableQuantity) || 0) + qty;
        } else         if (type === 'remove') {
          newAvailable = (Number(selectedInventoryProduct.availableQuantity) || 0) - qty;
        }
        await api(`/api/seller/inventory/${productId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            availableQuantity: newAvailable,
            adjustmentType: type,
            reason: reason.trim(),
            reference: reference?.trim() || undefined,
          }),
        });
        notify(`Stock ${type === 'set' ? 'updated' : type} successfully.`);
        closeStockAdjustment();
        await refreshData();
      } catch (error) {
        notify(error.message);
      }
    };

    const loadStockHistory = async (productId, page = 1) => {
      setStockHistoryLoading(true);
      try {
        const data = await api(`/api/seller/inventory/${productId}/history?page=${page}&pageSize=20`);
        if (data?.movements) {
          setStockHistory(data.movements);
          setStockHistoryPagination(data.pagination);
        } else if (Array.isArray(data)) {
          setStockHistory(data);
          setStockHistoryPagination({ page: 1, pageSize: 20, total: data.length, totalPages: 1 });
        } else {
          setStockHistory([]);
          setStockHistoryPagination({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
        }
      } catch (error) {
        if (error.status === 404) {
          setStockHistory([]);
          setStockHistoryPagination({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
        } else {
          notify(error.message);
        }
      } finally {
        setStockHistoryLoading(false);
      }
    };

    const openHistory = async (item) => {
      setSelectedInventoryProduct(item);
      await loadStockHistory(item.productId);
    };

    return <>
      <div className="sp-heading">
        <div>
          <span className="sp-eyebrow">Stock control</span>
          <h1>Inventory</h1>
          <p>Manage stock levels, track availability, and monitor low-stock alerts.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button className="sp-button secondary" onClick={() => { setInventoryRefreshKey(k => k + 1); refreshData(); }}><RefreshCw size={15} /> Refresh</button>
        </div>
      </div>

      {inventoryError && (
        <div className="sp-alert error" role="alert" style={{ marginBottom: '16px' }}>
          <strong>Failed to load inventory:</strong> {inventoryError}
          <button className="sp-button secondary" style={{ marginLeft: '12px' }} onClick={() => { setInventoryRefreshKey(k => k + 1); refreshData(); }}>Try again</button>
        </div>
      )}

      {inventoryLoading && inventory.length === 0 && (
        <section className="sp-card" role="status">
          <div className="sp-empty" style={{ padding: '48px' }}>
            <RefreshCw size={32} style={{ color: 'var(--muted)', marginBottom: '16px', animation: 'spin 1s linear infinite' }} />
            <p>Loading inventory from database…</p>
          </div>
        </section>
      )}

      {!inventoryLoading && !inventoryError && inventory.length === 0 && (
        <section className="sp-card">
          <EmptyState>No inventory records found. Add products to see them here.</EmptyState>
        </section>
      )}

      {!inventoryLoading && !inventoryError && inventory.length > 0 && (
        <>
          <section className="sp-stats sp-dashboard-kpis" aria-label="Inventory overview">
            <Stat label="Total Products" value={totalProducts.toLocaleString()} note="All seller listings" icon={Package} tone="blue" />
            <Stat label="Total Stock (Qty)" value={totalStock.toLocaleString()} note="Sum of product stock_quantity" icon={Box} />
            <Stat label="Available to Sell" value={totalAvailable.toLocaleString()} note="Inventory available_quantity" icon={Check} tone="green" />
            <Stat label="Reserved" value={totalReserved.toLocaleString()} note="Allocated for pending orders" icon={AlertTriangle} tone="orange" />
            <Stat label="Low Stock" value={lowStockItems.length.toLocaleString()} note="Above zero, at or below alert threshold" icon={AlertTriangle} tone="orange" />
            <Stat label="Out of Stock" value={outOfStockItems.length.toLocaleString()} note="No available units" icon={XCircle} tone="red" />
            <Stat label="Active Products" value={activeProducts.toLocaleString()} note="Approved and visible in marketplace" icon={ShieldCheck} tone="green" />
            <Stat label="Pending Approval" value={pendingApprovalProducts.toLocaleString()} note="Awaiting admin review" icon={Clock} tone="orange" />
          </section>

      <section className="sp-card sp-table-wrap">
        <div className="sp-toolbar sp-product-filters" style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--line)' }}>
          <label className="sp-search" style={{ flex: '1 1 280px' }}>
            <Search size={16} />
            <input
              aria-label="Search inventory"
              placeholder="Search product name or SKU..."
              value={inventorySearch}
              onChange={(e) => { setInventorySearch(e.target.value); setInventoryCurrentPage(1); }}
            />
          </label>
          <select
            aria-label="Filter by category"
            value={inventoryCategoryFilter}
            onChange={(e) => { setInventoryCategoryFilter(e.target.value); setInventoryCurrentPage(1); }}
            style={{ minWidth: '180px' }}
          >
            <option value="">All Categories</option>
            {inventoryCategories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
          </select>
          <select
            aria-label="Filter by stock status"
            value={inventoryStockFilter}
            onChange={(e) => { setInventoryStockFilter(e.target.value); setInventoryCurrentPage(1); }}
            style={{ minWidth: '160px' }}
          >
            <option value="">All Stock Status</option>
            <option value="in-stock">In Stock</option>
            <option value="low-stock">Low Stock</option>
            <option value="out-of-stock">Out of Stock</option>
          </select>
          <select
            aria-label="Sort inventory"
            value={inventorySort}
            onChange={(e) => { setInventorySort(e.target.value); setInventoryCurrentPage(1); }}
            style={{ minWidth: '180px' }}
          >
            <option value="name-asc">Name: A–Z</option>
            <option value="name-desc">Name: Z–A</option>
            <option value="stock-asc">Available: Low to High</option>
            <option value="stock-desc">Available: High to Low</option>
            <option value="updated-desc">Recently Updated</option>
            <option value="updated-asc">Oldest Updated</option>
          </select>
        </div>

        <div className="sp-scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Available</th>
                <th>Reserved</th>
                <th>Low Stock Alert</th>
                <th>Unit</th>
                <th>Stock Status</th>
                <th>Last Updated</th>
                <th style={{ width: '180px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedInventory.map((item) => {
                const status = getStockStatus(item);
                return (
                  <tr key={item.productId} className={status.tone === 'out-of-stock' ? 'sp-out-of-stock-row' : status.tone === 'low-stock' ? 'sp-low-stock-row' : ''}>
                    <td>
                      <div className="sp-product-cell">
                        {item.image ? <img src={item.image} alt="" /> : <Package size={18} />}
                        <strong>{item.name}</strong>
                      </div>
                    </td>
                    <td>{item.sku || '—'}</td>
                    <td>{item.category || '—'}</td>
                    <td><strong>{Number(item.availableQuantity || 0).toLocaleString()}</strong></td>
                    <td>{Number(item.reservedQuantity || 0).toLocaleString()}</td>
                    <td><span className="sp-low-stock-alert">{Number(item.lowStockAlert || 10)}</span></td>
                    <td>{item.unit || '—'}</td>
                    <td><span className={`sp-stock-badge sp-stock-badge-${status.tone}`}>{status.label}</span></td>
                    <td className="sp-updated-cell">{item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '—'}</td>
                    <td>
                      <div className="sp-inventory-actions">
                        <button
                          className="sp-icon-button"
                          title="Adjust stock"
                          aria-label={`Adjust stock for ${item.name}`}
                          onClick={() => openStockAdjustment(item, 'set')}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="sp-icon-button"
                          title="Add stock"
                          aria-label={`Add stock for ${item.name}`}
                          onClick={() => openStockAdjustment(item, 'add')}
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          className="sp-icon-button"
                          title="Remove stock"
                          aria-label={`Remove stock for ${item.name}`}
                          onClick={() => openStockAdjustment(item, 'remove')}
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          className="sp-icon-button"
                          title="View history"
                          aria-label={`View stock history for ${item.name}`}
                          onClick={() => openHistory(item)}
                        >
                          <History size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!paginatedInventory.length && (
                <tr>
                  <td colSpan="10"><EmptyState>No inventory records match the current filters.</EmptyState></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredInventory.length > 0 && (
          <div className="sp-product-pagination">
            <span>Page {currentPage} of {totalPages} · {filteredInventory.length} products</span>
            <div>
              <button className="sp-button secondary" type="button" disabled={currentPage <= 1} onClick={() => setInventoryCurrentPage(p => Math.max(1, p - 1))}><ChevronLeft size={14} /> Previous</button>
              <button className="sp-button secondary" type="button" disabled={currentPage >= totalPages} onClick={() => setInventoryCurrentPage(p => Math.min(totalPages, p + 1))}>Next <ChevronRight size={14} /></button>
            </div>
          </div>
        )}
      </section>
        </>
      )}

      {stockAdjustmentOpen && selectedInventoryProduct && (
        <div className="sp-backdrop" onClick={closeStockAdjustment}>
          <section className="sp-drawer sp-stock-adjustment-drawer" role="dialog" aria-modal="true" aria-labelledby="stock-adjustment-title" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-head">
              <div>
                <span className="sp-eyebrow">Stock Adjustment</span>
                <h2 id="stock-adjustment-title">{selectedInventoryProduct.name}</h2>
              </div>
              <button aria-label="Close" onClick={closeStockAdjustment}><X size={18} /></button>
            </div>
            <form onSubmit={handleStockAdjustmentSubmit}>
              <div className="sp-detail" style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
                <div className="sp-detail-line"><span>SKU</span><b>{selectedInventoryProduct.sku || '—'}</b></div>
                <div className="sp-detail-line"><span>Category</span><b>{selectedInventoryProduct.category || '—'}</b></div>
                <div className="sp-detail-line"><span>Current Available</span><b>{Number(selectedInventoryProduct.availableQuantity || 0).toLocaleString()} {selectedInventoryProduct.unit || ''}</b></div>
                <div className="sp-detail-line"><span>Reserved</span><b>{Number(selectedInventoryProduct.reservedQuantity || 0).toLocaleString()}</b></div>
                <div className="sp-detail-line"><span>Low Stock Alert</span><b>{Number(selectedInventoryProduct.lowStockAlert || 10)}</b></div>
              </div>
              <div style={{ padding: '20px' }}>
                <div className="sp-form-grid">
                  <label>
                    Adjustment Type
                    <select value={stockAdjustment.type} onChange={(e) => setStockAdjustment({ ...stockAdjustment, type: e.target.value })}>
                      <option value="set">Set Quantity (Absolute)</option>
                      <option value="add">Add Stock</option>
                      <option value="remove">Remove Stock</option>
                    </select>
                  </label>
                  <label>
                    Quantity
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={stockAdjustment.quantity}
                      onChange={(e) => setStockAdjustment({ ...stockAdjustment, quantity: e.target.value })}
                      placeholder="Enter quantity"
                    />
                  </label>
                  <label className="sp-form-wide">
                    Reason (Required)
                    <textarea
                      rows="3"
                      maxLength="500"
                      required
                      value={stockAdjustment.reason}
                      onChange={(e) => setStockAdjustment({ ...stockAdjustment, reason: e.target.value })}
                      placeholder="e.g., Received new shipment, Damaged goods write-off, Manual correction..."
                    />
                  </label>
                  <label className="sp-form-wide">
                    Reference (Optional)
                    <input
                      type="text"
                      maxLength="100"
                      value={stockAdjustment.reference}
                      onChange={(e) => setStockAdjustment({ ...stockAdjustment, reference: e.target.value })}
                      placeholder="e.g., PO-2024-001, ORD-2024-045, ADJ-2024-001..."
                    />
                  </label>
                </div>
                <div className="sp-form-actions" style={{ marginTop: '20px' }}>
                  <button className="sp-button secondary" type="button" onClick={closeStockAdjustment}>Cancel</button>
                  <button className="sp-button primary" type="submit">
                    {stockAdjustment.type === 'add' ? 'Add Stock' : stockAdjustment.type === 'remove' ? 'Remove Stock' : 'Update Quantity'}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedInventoryProduct && stockHistory.length >= 0 && (
        <div className="sp-backdrop" onClick={() => { setSelectedInventoryProduct(null); setStockHistory([]); setStockHistoryPagination({ page: 1, pageSize: 20, total: 0, totalPages: 0 }); }}>
          <section className="sp-drawer sp-stock-history-drawer" role="dialog" aria-modal="true" aria-labelledby="stock-history-title" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-head">
              <div>
                <span className="sp-eyebrow">Stock History</span>
                <h2 id="stock-history-title">{selectedInventoryProduct.name}</h2>
              </div>
              <button aria-label="Close" onClick={() => { setSelectedInventoryProduct(null); setStockHistory([]); setStockHistoryPagination({ page: 1, pageSize: 20, total: 0, totalPages: 0 }); }}><X size={18} /></button>
            </div>
            <div style={{ padding: '20px', maxHeight: '60vh', overflow: 'auto' }}>
              {stockHistoryLoading ? (
                <div className="sp-empty" role="status">Loading stock history…</div>
              ) : stockHistory.length === 0 ? (
                <div className="sp-empty">
                  <FileText size={32} style={{ color: 'var(--muted)', marginBottom: '12px' }} />
                  <p>No stock movement history available for this product.</p>
                </div>
              ) : (
                <>
                  <div className="sp-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Date & Time</th>
                          <th>Type</th>
                          <th>Previous Qty</th>
                          <th>New Qty</th>
                          <th>Change</th>
                          <th>Reason</th>
                          <th>Reference</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stockHistory.map((entry, idx) => (
                          <tr key={idx}>
                            <td>{entry.createdAt ? new Date(entry.createdAt).toLocaleString() : '—'}</td>
                            <td><span className={`sp-stock-badge sp-stock-badge-${entry.type === 'in' ? 'in-stock' : entry.type === 'out' ? 'out-of-stock' : 'low-stock'}`}>{entry.type === 'in' ? 'Stock In' : entry.type === 'out' ? 'Stock Out' : 'Adjustment'}</span></td>
                            <td>{entry.previousQuantity?.toLocaleString() ?? '—'}</td>
                            <td>{entry.newQuantity?.toLocaleString() ?? '—'}</td>
                            <td className={entry.change >= 0 ? 'sp-positive' : 'sp-negative'}>{entry.change >= 0 ? '+' : ''}{entry.change?.toLocaleString() ?? '—'}</td>
                            <td>{entry.reason || '—'}</td>
                            <td>{entry.reference || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {stockHistoryPagination.totalPages > 1 && (
                    <div className="sp-product-pagination" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--line)' }}>
                      <span>Page {stockHistoryPagination.page} of {stockHistoryPagination.totalPages} · {stockHistoryPagination.total} records</span>
                      <div>
                        <button
                          className="sp-button secondary"
                          type="button"
                          disabled={stockHistoryPagination.page <= 1 || stockHistoryLoading}
                          onClick={() => loadStockHistory(selectedInventoryProduct.productId, stockHistoryPagination.page - 1)}
                        >
                          <ChevronLeft size={14} /> Previous
                        </button>
                        <button
                          className="sp-button secondary"
                          type="button"
                          disabled={stockHistoryPagination.page >= stockHistoryPagination.totalPages || stockHistoryLoading}
                          onClick={() => loadStockHistory(selectedInventoryProduct.productId, stockHistoryPagination.page + 1)}
                        >
                          Next <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>;
  }

  function ordersPage() {
    const statusOptions = [
      { value: 'pending', label: 'Pending' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'processing', label: 'Processing' },
      { value: 'shipped', label: 'Shipped' },
      { value: 'delivered', label: 'Delivered' },
      { value: 'cancelled', label: 'Cancelled' },
    ];

    return <>
      <div className="sp-heading">
        <div>
          <span className="sp-eyebrow">Commerce</span>
          <h1>Orders</h1>
          <p>Manage seller orders with status tracking, search, filters, and detailed views.</p>
        </div>
        <button className="sp-button secondary" onClick={() => setOrderRefreshKey(k => k + 1)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {orderNotice.message && (
        <div className={`sp-alert ${orderNotice.type === 'error' ? 'error' : 'success'}`} role={orderNotice.type === 'error' ? 'alert' : 'status'}>
          {orderNotice.message}
        </div>
      )}

      <section className="sp-card sp-table-wrap">
        <div className="sp-toolbar">
          <label className="sp-search">
            <Search size={16} />
            <input
              placeholder="Search order ID, order number, product, or customer..."
              value={query}
              onChange={(event) => { setQuery(event.target.value); setOrderPage(1); }}
            />
          </label>
          <label>
            Status
            <select value={orderStatusFilter} onChange={(event) => { setOrderStatusFilter(event.target.value); setOrderPage(1); }}>
              <option value="">All statuses</option>
              {statusOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </label>
          <label>
            From
            <input type="date" value={orderFromDate} onChange={(event) => { setOrderFromDate(event.target.value); setOrderPage(1); }} />
          </label>
          <label>
            To
            <input type="date" value={orderToDate} onChange={(event) => { setOrderToDate(event.target.value); setOrderPage(1); }} />
          </label>
          <label>
            Sort
            <select value={orderSort} onChange={(event) => { setOrderSort(event.target.value); setOrderPage(1); }}>
              <option value="date-desc">Date: Newest first</option>
              <option value="date-asc">Date: Oldest first</option>
              <option value="amount-desc">Amount: High to low</option>
              <option value="amount-asc">Amount: Low to high</option>
              <option value="status-asc">Status: A-Z</option>
              <option value="status-desc">Status: Z-A</option>
              <option value="product-asc">Product: A-Z</option>
              <option value="product-desc">Product: Z-A</option>
            </select>
          </label>
        </div>

        {orderError && (
          <div className="sp-alert error" role="alert">
            {orderError}
            <button className="sp-button secondary" onClick={() => setOrderRefreshKey(k => k + 1)}>Try again</button>
          </div>
        )}

        {orderLoading ? (
          <div className="sp-card" role="status">Loading orders…</div>
        ) : !orderError && !orderRows.length ? (
          <section className="sp-card">
            <EmptyState>No orders match your filters.</EmptyState>
          </section>
        ) : !orderError && (
          <div className="sp-scroll">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Customer</th>
                  <th>Order Status</th>
                  <th>Payment Status</th>
                  <th>Delivery Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {orderRows.map((item) => (
                  <tr key={item.itemId}>
                    <td>#{item.orderNumber || item.orderId}</td>
                    <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <div className="sp-product-cell">
                        {item.productImage ? <img src={item.productImage} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} /> : <Package size={18} />}
                        <strong>{item.productName || '—'}</strong>
                      </div>
                    </td>
                    <td>{item.sku || '—'}</td>
                    <td>{Number(item.quantity || 0).toLocaleString()}</td>
                    <td><strong>{money(item.lineTotal)}</strong></td>
                    <td>{item.customerName || 'Customer'}</td>
                    <td><Badge value={item.status} /></td>
                    <td><Badge value={item.paymentStatus || 'pending'} /></td>
                    <td><Badge value={item.deliveryStatus || 'pending'} /></td>
                    <td>
                      <button
                        className="sp-button secondary"
                        onClick={() => {
                          setOrderNotice({ type: '', message: '' });
                          setSelectedOrderId((current) => current === item.orderId ? null : item.orderId);
                        }}
                      >
                        {selectedOrderId === item.orderId ? 'Close' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!orderLoading && !orderError && orderPagination.totalPages > 1 && (
          <div className="sp-form-actions">
            <button className="sp-button secondary" disabled={orderPage <= 1} onClick={() => setOrderPage(p => Math.max(1, p - 1))}>
              Previous
            </button>
            <span>Page {orderPagination.page} of {orderPagination.totalPages} · {orderPagination.total} items</span>
            <button className="sp-button secondary" disabled={orderPage >= orderPagination.totalPages} onClick={() => setOrderPage(p => Math.min(orderPagination.totalPages, p + 1))}>
              Next
            </button>
          </div>
        )}
      </section>

      {selectedOrderId && (
        <section className="sp-card sp-module">
          {orderDetailsLoading ? (
            <div role="status">Loading order details…</div>
          ) : orderDetailsError ? (
            <div className="sp-alert error" role="alert">
              {orderDetailsError}
              <button className="sp-button secondary" onClick={() => setOrderDetailsRefreshKey(k => k + 1)}>Try again</button>
            </div>
          ) : orderDetails && (
            <>
              <div className="sp-card-head">
                <div>
                  <h2>Order #{orderDetails.orderNumber || orderDetails.orderId}</h2>
                  <p>{orderDetails.customerName} · Order status: {displayStatus(orderDetails.status)}</p>
                </div>
                <Badge value={orderDetails.status} />
              </div>

              <div className="sp-stat-grid">
                <div className="sp-mini-stat">
                  <small>Customer</small>
                  <strong>{orderDetails.customerName}</strong>
                  <strong>{orderDetails.customerEmail}</strong>
                  <strong>{orderDetails.customerPhone || '—'}</strong>
                </div>
                <div className="sp-mini-stat">
                  <small>Order Date</small>
                  <strong>{orderDetails.createdAt ? new Date(orderDetails.createdAt).toLocaleString() : '—'}</strong>
                </div>
                <div className="sp-mini-stat">
                  <small>Delivery Address</small>
                  <strong>{orderDetails.deliveryAddress || 'No saved customer address'}</strong>
                  <small>Current default address; this schema has no order-address snapshot.</small>
                </div>
                <div className="sp-mini-stat">
                  <small>Delivery Status</small>
                  <strong><Badge value={orderDetails.deliveryStatus || 'pending'} /></strong>
                </div>
                <div className="sp-mini-stat">
                  <small>Payment Status</small>
                  <strong><Badge value={orderDetails.paymentStatus || 'pending'} /></strong>
                </div>
              </div>

              <div className="sp-quote-list">
                <h3>Seller Items in This Order</h3>
                {orderDetails.items.map((item, index) => (
                  <div className="sp-quote-item" key={`${item.productId}-${index}`}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      {item.productImage ? <img src={item.productImage} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} /> : <Package size={20} />}
                      <div>
                        <strong>{item.productName} × {item.quantity} {item.unit || ''}</strong>
                        <small>SKU: {item.sku || '—'} · Category: {item.category || '—'}</small>
                      </div>
                    </div>
                    <div>
                      <span><strong>{money(item.unitPrice)}</strong> each</span>
                      <span>{money(item.lineTotal)}</span>
                    </div>
                  </div>
                ))}
                <div className="sp-quote-item" style={{ borderTop: '1px solid var(--line)', paddingTop: '12px', marginTop: '8px' }}>
                  <div><strong>Seller Order Total</strong></div>
                  <div><span><strong>{money(orderDetails.items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0))}</strong></span></div>
                </div>
              </div>

              {(orderDetails.trackingId || orderDetails.deliveryPartner || orderDetails.estimatedDelivery) && (
                <div className="sp-quote-list">
                  <h3>Delivery Information</h3>
                  <div className="sp-stat-grid">
                    <div className="sp-mini-stat"><small>Delivery status</small><strong><Badge value={orderDetails.deliveryStatus || 'pending'} /></strong></div>
                    <div className="sp-mini-stat"><small>Delivery partner</small><strong>{orderDetails.deliveryPartner || '—'}</strong></div>
                    <div className="sp-mini-stat"><small>Tracking ID</small><strong>{orderDetails.trackingId || '—'}</strong></div>
                    <div className="sp-mini-stat"><small>Estimated delivery</small><strong>{orderDetails.estimatedDelivery ? new Date(orderDetails.estimatedDelivery).toLocaleString() : '—'}</strong></div>
                  </div>
                </div>
              )}

              {orderDetails.failureReason && (
                <div className="sp-alert error">
                  <strong>Recorded failure reason:</strong> {orderDetails.failureReason}
                </div>
              )}

              <div className="sp-quote-list">
                <h3>Payment Information</h3>
                <div className="sp-mini-stat"><small>Payment status</small><strong><Badge value={orderDetails.paymentStatus || 'pending'} /></strong></div>
                {Array.isArray(orderDetails.payments) && orderDetails.payments.length ? (
                  <div className="sp-quote-list" style={{ marginTop: 8 }}>
                    {orderDetails.payments.map((payment) => (
                      <div className="sp-quote-item" key={payment.id || payment.transactionId || payment.createdAt}>
                        <div>
                          <strong>{displayStatus(payment.status || 'pending')} · {(payment.paymentMethod || '—').toUpperCase()}</strong>
                          <small>Txn: {payment.transactionId || '—'}{payment.paidAt ? ` · Paid ${new Date(payment.paidAt).toLocaleString()}` : ''}</small>
                        </div>
                        <span><strong>{money(payment.amount)}</strong> {payment.currency || 'INR'}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="sp-muted">No payment transactions recorded for this order.</p>
                )}
              </div>

              <div className="sp-quote-list">
                <h3>Order Timeline</h3>
                {orderDetails.history.map((entry) => (
                  <div className="sp-quote-item" key={`${entry.type}-${entry.occurredAt}`}>
                    <strong>{entry.label}</strong>
                    <span>{entry.occurredAt ? new Date(entry.occurredAt).toLocaleString() : '—'}</span>
                  </div>
                ))}
                <p className="sp-muted">The database stores current order status and lifecycle timestamps, not a separate event log.</p>
              </div>

              <form className="sp-product-form" onSubmit={handleOrderStatusUpdate}>
                <h3>Update Order Status</h3>
                <div className="sp-form-grid">
                  <label>
                    Order Status
                    <select
                      required
                      value={orderDetails.status}
                      onChange={(event) => setOrderDetails({ ...orderDetails, status: event.target.value })}
                      disabled={orderStatusUpdating || orderDetails.status === 'delivered' || orderDetails.status === 'cancelled'}
                    >
                      {getAllowedOrderTransitions(orderDetails.status).map((status) => (
                        <option key={status} value={status}>{displayStatus(status)}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="sp-muted">Only valid status transitions are allowed. Delivered or cancelled orders cannot be changed. Multi-seller orders cannot be updated from this panel if the global order schema cannot safely isolate seller status.</p>
                <div className="sp-form-actions">
                  <button className="sp-button primary" type="submit" disabled={orderStatusUpdating || orderDetails.status === 'delivered' || orderDetails.status === 'cancelled' || !(orderStatusTransitions[String(orderDetails.status).toLowerCase()] || []).length}>
                    {orderStatusUpdating ? 'Updating…' : 'Save Status'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      )}
    </>;
  }

  async function handleOrderStatusUpdate(event) {
    event.preventDefault();
    if (!orderDetails || orderStatusUpdating) return;

    const newStatus = orderDetails.status;
    const allowed = orderStatusTransitions[String(orderDetailsPreviousStatus.current || '').toLowerCase()] || [];
    if (!allowed.includes(newStatus)) {
      setOrderNotice({ type: 'error', message: 'Select a valid next status before saving.' });
      return;
    }
    if (!window.confirm(`Update order status to ${displayStatus(newStatus)}? This will be saved to the database.`)) {
      return;
    }

    const previousStatus = orderDetailsPreviousStatus.current;
    setOrderStatusUpdating(true);
    setOrderNotice({ type: '', message: '' });
    try {
      await api(`/api/seller/orders/${selectedOrderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setOrderNotice({ type: 'success', message: `Order status updated to ${displayStatus(newStatus)}.` });
      setOrderRefreshKey(k => k + 1);
      setOrderDetailsRefreshKey(k => k + 1);
    } catch (error) {
      setOrderNotice({ type: 'error', message: error.message });
      setOrderDetails(prev => prev ? { ...prev, status: previousStatus || prev.status } : null);
    } finally {
      setOrderStatusUpdating(false);
    }
  }

  async function saveDelivery(event) {
    event.preventDefault();
    if (deliveryForm.deliveryStatus === 'delivered'
        && deliveryDetails?.deliveryStatus !== 'delivered'
        && !window.confirm('Confirm that this shipment has actually been delivered?')) {
      return;
    }
    const deliveryConfirmed = deliveryForm.deliveryStatus === 'delivered'
      && deliveryDetails?.deliveryStatus !== 'delivered';
    if (deliveryForm.deliveryStatus === 'failed' && !deliveryForm.failureReason.trim()) {
      setDeliveryNotice({ type: 'error', message: 'Enter the actual reason for the delivery failure.' });
      return;
    }

    setDeliverySaving(true);
    setDeliveryNotice({ type: '', message: '' });
    try {
      await api(`/api/seller/deliveries/${selectedDeliveryOrderId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...deliveryForm,
          estimatedDelivery: deliveryForm.estimatedDelivery || null,
          ...(deliveryConfirmed ? { deliveryConfirmed: true } : {}),
        }),
      });
      setDeliveryNotice({ type: 'success', message: 'Delivery information saved.' });
      setDeliveryRefreshKey((key) => key + 1);
      setDeliveryDetailsRefreshKey((key) => key + 1);
    } catch (error) {
      setDeliveryNotice({ type: 'error', message: error.message });
    } finally {
      setDeliverySaving(false);
    }
  }

function deliveryModulePage() {
    const summary = deliverySummary || {};
    const statusOptions = selectedDeliveryOrderId
      ? [...new Set([
        deliveryDetails?.deliveryStatus || 'pending',
        ...(deliveryStatusTransitions[deliveryDetails?.deliveryStatus || 'pending'] || []),
      ])]
      : [];
    return <>
      <div className="sp-heading"><div><span className="sp-eyebrow">Fulfillment</span><h1>Delivery Management</h1><p>Delivery records and seller order lines from MySQL. Orders without a delivery record are shown as pending.</p></div><button className="sp-button secondary" onClick={() => setDeliveryRefreshKey((key) => key + 1)}><Activity size={15} /> Refresh</button></div>
      <div className="sp-stats sp-four">
        <Stat label="Total shipments" value={Number(summary.totalDeliveries || 0).toLocaleString()} note="Non-cancelled seller orders" icon={Truck} />
        <Stat label="Pending dispatch" value={Number(summary.pending || 0).toLocaleString()} note="Includes orders without a delivery record" icon={Activity} tone="orange" />
        <Stat label="Processing" value={Number(summary.processing || 0).toLocaleString()} note="Order being prepared" icon={Activity} tone="blue" />
        <Stat label="Ready for dispatch" value={Number(summary.readyForDispatch || 0).toLocaleString()} note="Awaiting carrier pickup" icon={Package} tone="purple" />
        <Stat label="Assigned" value={Number(summary.assigned || 0).toLocaleString()} note="Delivery partner recorded" icon={Users} tone="blue" />
        <Stat label="Picked up" value={Number(summary.pickedUp || 0).toLocaleString()} note="Carrier pickup recorded" icon={Package} tone="purple" />
        <Stat label="In transit" value={Number(summary.inTransit || 0).toLocaleString()} note="In transit or out for delivery" icon={Truck} tone="blue" />
        <Stat label="Delivered" value={Number(summary.delivered || 0).toLocaleString()} note="Explicit delivery confirmation" icon={Check} />
        <Stat label="Shipped" value={Number(summary.shipped || 0).toLocaleString()} note="Orders marked as shipped" icon={Truck} tone="blue" />
        <Stat label="Failed" value={Number(summary.failed || 0).toLocaleString()} note="Failure reason recorded" icon={AlertTriangle} tone="orange" />
      </div>
      <div className="sp-toolbar">
        <label className="sp-search"><Search size={16} /><input placeholder="Search order ID or order number..." value={query} onChange={(event) => { setQuery(event.target.value); setDeliveryPage(1); }} /></label>
        <label className="sp-search"><Search size={16} /><input placeholder="Search product name..." value={deliveryProductFilter} onChange={(event) => { setDeliveryProductFilter(event.target.value); setDeliveryPage(1); }} /></label>
        <label>Status<select value={deliveryStatusFilter} onChange={(event) => { setDeliveryStatusFilter(event.target.value); setDeliveryPage(1); }}>
          <option value="">All statuses</option>
          {Object.entries(deliveryStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>From<input type="date" value={deliveryFromDate} onChange={(event) => { setDeliveryFromDate(event.target.value); setDeliveryPage(1); }} /></label>
        <label>To<input type="date" value={deliveryToDate} onChange={(event) => { setDeliveryToDate(event.target.value); setDeliveryPage(1); }} /></label>
        <label>Sort<select value={deliverySort} onChange={(event) => { setDeliverySort(event.target.value); setDeliveryPage(1); }}>
          <option value="date-desc">Date: Newest first</option>
          <option value="date-asc">Date: Oldest first</option>
          <option value="amount-desc">Amount: High to low</option>
          <option value="amount-asc">Amount: Low to high</option>
          <option value="status-asc">Status: A-Z</option>
          <option value="status-desc">Status: Z-A</option>
        </select></label>
      </div>
      {deliveryNotice.message && <div className={`sp-alert ${deliveryNotice.type === 'error' ? 'error' : 'success'}`} role={deliveryNotice.type === 'error' ? 'alert' : 'status'}>{deliveryNotice.message}</div>}
      {deliveryError && <div className="sp-alert error" role="alert">{deliveryError}<button className="sp-button secondary" onClick={() => setDeliveryRefreshKey((key) => key + 1)}>Try again</button></div>}
      {deliveryLoading ? <section className="sp-card" role="status">Loading deliveries…</section>
        : !deliveryError && !deliveryRows.length ? <section className="sp-card"><EmptyState>No seller orders require delivery for these filters.</EmptyState></section>
          : !deliveryError && <section className="sp-card sp-table-wrap"><div className="sp-scroll"><table>
            <thead><tr><th>Order</th><th>Order Date</th><th>Product</th><th>SKU</th><th>Qty</th><th>Amount</th><th>Customer</th><th>Order Status</th><th>Delivery Status</th><th>Tracking ID</th><th>Estimated Delivery</th><th>Details</th></tr></thead>
            <tbody>{deliveryRows.map((delivery) => <tr key={delivery.itemId || delivery.orderId}>
              <td>#{delivery.orderNumber || delivery.orderId}</td>
              <td>{delivery.orderCreatedAt ? new Date(delivery.orderCreatedAt).toLocaleDateString() : '—'}</td>
              <td>
                <div className="sp-product-cell">
                  {delivery.productImage ? <img src={delivery.productImage} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} /> : <Package size={18} />}
                  <strong>{delivery.productName || '—'}</strong>
                </div>
              </td>
              <td>{delivery.sku || '—'}</td>
              <td>{Number(delivery.quantity || 0).toLocaleString()}</td>
              <td><strong>{money(delivery.orderAmount)}</strong></td>
              <td>{delivery.customerName || 'Customer'}</td>
              <td><Badge value={delivery.orderStatus} /></td>
              <td><Badge value={delivery.deliveryStatus || 'pending'} /></td>
              <td>{delivery.trackingId || '—'}</td>
              <td>{delivery.estimatedDelivery ? new Date(delivery.estimatedDelivery).toLocaleDateString() : '—'}</td>
              <td><button className="sp-button secondary" onClick={() => {
                setDeliveryNotice({ type: '', message: '' });
                setSelectedDeliveryOrderId((current) => current === delivery.orderId ? null : delivery.orderId);
              }}>{selectedDeliveryOrderId === delivery.orderId ? 'Close' : 'View / update'}</button></td>
            </tr>)}</tbody>
          </table></div></section>}
      {!deliveryLoading && !deliveryError && deliveryPagination.totalPages > 1 && <div className="sp-form-actions">
        <button className="sp-button secondary" disabled={deliveryPage <= 1} onClick={() => setDeliveryPage((current) => current - 1)}>Previous</button>
        <span>Page {deliveryPagination.page} of {deliveryPagination.totalPages} · {deliveryPagination.total} items</span>
        <button className="sp-button secondary" disabled={deliveryPage >= deliveryPagination.totalPages} onClick={() => setDeliveryPage((current) => current + 1)}>Next</button>
      </div>}
      {selectedDeliveryOrderId && (
        <section className="sp-card sp-module">
          {deliveryDetailsLoading ? (
            <div role="status">Loading delivery details…</div>
          ) : deliveryDetailsError ? (
            <div className="sp-alert error" role="alert">{deliveryDetailsError}<button className="sp-button secondary" onClick={() => setDeliveryDetailsRefreshKey((key) => key + 1)}>Try again</button></div>
          ) : deliveryDetails ? (
            <>
              <div className="sp-card-head"><div><h2>Order #{deliveryDetails.orderNumber || deliveryDetails.orderId}</h2><p>{deliveryDetails.customerName} · Order status: {displayStatus(deliveryDetails.orderStatus)}</p></div><Badge value={deliveryDetails.deliveryStatus} /></div>
              <div className="sp-stat-grid">
                <div className="sp-mini-stat"><small>Customer contact</small><strong>{deliveryDetails.customerEmail || '—'}</strong><strong>{deliveryDetails.customerPhone || '—'}</strong></div>
                <div className="sp-mini-stat"><small>Delivery address</small><strong>{deliveryDetails.deliveryAddress || 'No saved customer address'}</strong><small>Current default address; this schema has no order-address snapshot.</small></div>
                <div className="sp-mini-stat"><small>Tracking ID</small><strong>{deliveryDetails.trackingId || 'Not provided'}</strong></div>
                <div className="sp-mini-stat"><small>Recorded timestamps</small><strong>Dispatch: {deliveryDetails.dispatchedAt ? new Date(deliveryDetails.dispatchedAt).toLocaleString() : '—'}</strong><strong>Delivered: {deliveryDetails.deliveredAt ? new Date(deliveryDetails.deliveredAt).toLocaleString() : '—'}</strong></div>
              </div>
              <div className="sp-quote-list"><h3>Seller items in this order</h3>{deliveryDetails.items.map((item, index) => <div className="sp-quote-item" key={`${item.productId}-${index}`}><div><strong>{item.productName} × {item.quantity}</strong></div><div><span>{money(item.lineTotal)}</span></div></div>)}</div>
              {deliveryDetails.failureReason && <div className="sp-alert error"><strong>Recorded failure reason:</strong> {deliveryDetails.failureReason}</div>}
              <div className="sp-quote-list"><h3>Recorded order and shipment history</h3>{deliveryDetails.history.map((entry) => <div className="sp-quote-item" key={`${entry.type}-${entry.occurredAt}`}><strong>{entry.label}</strong><span>{entry.occurredAt ? new Date(entry.occurredAt).toLocaleString() : '—'}</span></div>)}<p className="sp-muted">The database stores current delivery status and lifecycle timestamps, not a separate event log.</p></div>
              <form className="sp-product-form" onSubmit={saveDelivery}>
                <h3>Update delivery</h3>
                <div className="sp-form-grid">
                  <label>Delivery status<select required value={deliveryForm.deliveryStatus} onChange={(event) => setDeliveryForm({ ...deliveryForm, deliveryStatus: event.target.value })}>
                    {statusOptions.map((status) => <option key={status} value={status}>{deliveryStatusLabels[status]}</option>)}
                  </select></label>
                  <label>Delivery partner<input maxLength="150" value={deliveryForm.deliveryPartner} onChange={(event) => setDeliveryForm({ ...deliveryForm, deliveryPartner: event.target.value })} placeholder="Enter the actual assigned partner" /></label>
                  <label>Delivery person<input maxLength="150" value={deliveryForm.deliveryPersonName} onChange={(event) => setDeliveryForm({ ...deliveryForm, deliveryPersonName: event.target.value })} /></label>
                  <label>Delivery phone<input maxLength="15" value={deliveryForm.deliveryPhone} onChange={(event) => setDeliveryForm({ ...deliveryForm, deliveryPhone: event.target.value })} /></label>
                  <label>Tracking ID<input maxLength="150" value={deliveryForm.trackingId} onChange={(event) => setDeliveryForm({ ...deliveryForm, trackingId: event.target.value })} /></label>
                  <label>Estimated delivery<input type="date" min={new Date().toISOString().slice(0, 10)} value={deliveryForm.estimatedDelivery} onChange={(event) => setDeliveryForm({ ...deliveryForm, estimatedDelivery: event.target.value })} /></label>
                  {deliveryForm.deliveryStatus === 'failed' && <label className="sp-form-wide">Failure reason<textarea required maxLength="2000" rows="2" value={deliveryForm.failureReason} onChange={(event) => setDeliveryForm({ ...deliveryForm, failureReason: event.target.value })} /></label>}
                  <label className="sp-form-wide">Delivery notes<textarea maxLength="5000" rows="3" value={deliveryForm.deliveryNotes} onChange={(event) => setDeliveryForm({ ...deliveryForm, deliveryNotes: event.target.value })} /></label>
                </div>
                <p className="sp-muted">Dispatch and delivered timestamps are recorded by the server when those statuses are explicitly selected. Mark delivered only after confirmation.</p>
                <div className="sp-form-actions"><button className="sp-button primary" type="submit" disabled={deliverySaving}>{deliverySaving ? 'Saving…' : 'Save delivery update'}</button></div>
              </form>
            </>
          ) : null}
        </section>
      )}
    </>;
  }

  function customersPage() {
    const history = customerHistory?.orders || [];
    const detail = customerDetail?.customer || null;
    const summary = customerDetail?.summary || null;
    const selected = customers.find((customer) => customer.customerId === selectedCustomerId);
    const segments = customerSegments?.segments || {};

    const crmTabs = [
      { id: 'overview', label: 'CRM Overview', icon: LayoutDashboard },
      { id: 'list', label: 'Customer List', icon: Users },
      { id: 'segments', label: 'Segments', icon: ShieldCheck },
      { id: 'insights', label: 'Insights', icon: BarChart3 },
    ];

    return <>
      <div className="sp-heading"><div><span className="sp-eyebrow">Customer relationships</span><h1>Customers</h1><p>Customers and purchase totals from orders containing your products.</p></div><button className="sp-button secondary" onClick={() => setCustomerRefreshKey((key) => key + 1)}><Activity size={15} /> Refresh</button></div>

      <nav className="sp-crm-tabs" aria-label="Customer CRM sections">
        {crmTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`sp-crm-tab ${crmTab === tab.id ? 'active' : ''}`}
            onClick={() => setCrmTab(tab.id)}
          >
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </nav>

      {crmTab === 'overview' && (
        <crmOverviewPage />
      )}

      {crmTab === 'list' && (
        <customerListPage />
      )}

      {crmTab === 'segments' && (
        <customerSegmentsPage />
      )}

      {crmTab === 'insights' && (
        <customerInsightsPage />
      )}

      {selectedCustomerId && (
        <customerDetailSection />
      )}
    </>;
  }

  function crmOverviewPage() {
    const overview = crmOverview;
    const segments = overview?.segments || {};
    const totalCustomers = overview?.totalCustomers || 0;
    const totalOrders = overview?.totalOrders || 0;
    const totalRevenue = overview?.totalRevenue || 0;
    const avgOrderValue = overview?.avgOrderValue || 0;
    const repeatRate = overview?.repeatPurchaseRate || 0;

    return (
      <>
        <div className="sp-heading" style={{ marginBottom: 16 }}>
          <div><span className="sp-eyebrow">CRM Overview</span><h1>Customer Relationship Management</h1><p>Insights derived from actual order data containing your products.</p></div>
        </div>

        <div className="sp-stats sp-four">
          <Stat label="Total Customers" value={totalCustomers.toLocaleString()} note="Purchased your products" icon={Users} />
          <Stat label="Total Orders" value={totalOrders.toLocaleString()} note="Seller-specific orders" icon={ShoppingBag} tone="blue" />
          <Stat label="Total Revenue" value={money(totalRevenue)} note="From your products" icon={DollarSign} tone="green" />
          <Stat label="Avg Order Value" value={money(avgOrderValue)} note="Per order" icon={TrendingUp} tone="purple" />
        </div>

        <div className="sp-stats sp-four" style={{ marginTop: 12 }}>
          <Stat label="Repeat Purchase Rate" value={`${repeatRate}%`} note="Customers with 2+ orders" icon={RotateCcw} />
          <Stat label="Segments" value={Object.keys(segments).length} note="Auto-segmented customers" icon={ShieldCheck} tone="purple" />
          <Stat label="New This Month" value={overview?.newThisMonth?.toLocaleString() || '0'} note="First-time buyers" icon={UserPlus} tone="green" />
          <Stat label="At Risk" value={overview?.atRisk?.toLocaleString() || '0'} note="No purchase 90+ days" icon={AlertTriangle} tone="red" />
        </div>

        {crmOverviewLoading && <section className="sp-card" role="status">Loading CRM overview…</section>}
        {crmOverviewError && <div className="sp-alert error" role="alert">{crmOverviewError}<button className="sp-button secondary" onClick={() => setCrmOverviewRefreshKey((key) => key + 1)}>Try again</button></div>}

        {!crmOverviewLoading && !crmOverviewError && overview && (
          <>
            <section className="sp-card" style={{ marginTop: 16 }}>
              <div className="sp-card-head">
                <h3>Customer Segments</h3>
                <p>Automatically segmented by purchasing behaviour (data-derived, not arbitrary thresholds)</p>
              </div>
              <div className="sp-segment-summary">
                {Object.entries(segments).map(([key, segment]) => (
                  <div key={key} className="sp-segment-card">
                    <div className="sp-segment-head">
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16 }}>{segment.label}</h3>
                        <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 12 }}>{segment.customerCount} customer{(segment.customerCount !== 1 ? 's' : '')}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 24, fontWeight: 800, color: '#064E3B' }}>{segment.percentage}%</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>of purchasing customers</div>
                      </div>
                    </div>
                    <div className="sp-segment-meta">
                      <div className="sp-segment-stat"><span>Orders</span><strong>{segment.totalOrders}</strong></div>
                      <div className="sp-segment-stat"><span>Purchase value</span><strong>{money(segment.totalPurchaseValue)}</strong></div>
                    </div>
                    <p className="sp-segment-def" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>{segment.definition}</p>
                    {segment.customers && segment.customers.length > 0 && (
                      <div className="sp-segment-customers">
                        <table><thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Value</th><th>Last order</th></tr></thead><tbody>
                          {segment.customers.slice(0, 5).map((c) => <tr key={c.customerId}>
                            <td><strong>{c.customerName}</strong></td>
                            <td>{c.email || '—'}</td>
                            <td>{Number(c.totalOrders || 0).toLocaleString()}</td>
                            <td>{money(c.purchaseValue)}</td>
                            <td>{c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString() : '—'}</td>
                          </tr>)}
                        </tbody></table>
                        {segment.customers.length > 5 && <p className="sp-muted" style={{ fontSize: 11, marginTop: 4 }}>Showing first 5 of {segment.customers.length} customers.</p>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
<p className="sp-muted" style={{ fontSize: 11.5, marginTop: 12 }}>
                Segments overlap by design. A customer may appear in multiple segments (e.g. repeat and high-value). High-value and frequent thresholds are data-derived (top 25% quartile), not arbitrary monetary values.
              </p>
            </section>
          </>
        )}
      </>
    );
  }

  function customerListPage() {
    return (
      <>
        <div className="sp-heading"><div><span className="sp-eyebrow">Customer relationships</span><h1>Customers</h1><p>Customers and purchase totals from orders containing your products.</p></div><button className="sp-button secondary" onClick={() => setCustomerRefreshKey((key) => key + 1)}><Activity size={15} /> Refresh</button></div>
        <div className="sp-stats sp-four">
          <Stat label="Customers" value={customerPagination.total.toLocaleString()} note="Matched to your orders" icon={Users} />
          <Stat label="Showing" value={customers.length.toLocaleString()} note={`Page ${customerPagination.page}`} icon={Activity} tone="blue" />
          {customerSegments && (
            <>
              <Stat label="Segments" value={Object.keys(segments).length} note="Customer segments" icon={ShieldCheck} tone="purple" />
              <Stat label="Total Customer Value" value={money(customerSegments.totalSellerSpecificPurchases || 0)} note="Seller-specific purchases" icon={DollarSign} tone="green" />
            </>
          )}
        </div>
        <div className="sp-toolbar">
          <label className="sp-search"><Search size={16} /><input placeholder="Search customer, email, phone or ID..." value={query} onChange={(event) => { setQuery(event.target.value); setCustomerPage(1); }} /></label>
          <label>Order status <select value={customerStatus} onChange={(event) => { setCustomerStatus(event.target.value); setCustomerPage(1); }}>
            <option value="">All statuses</option>
            {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status} value={status}>{displayStatus(status)}</option>)}
          </select></label>
          <label>From date <input type="date" value={customerFromDate} onChange={(event) => { setCustomerFromDate(event.target.value); setCustomerPage(1); }} /></label>
          <label>To date <input type="date" value={customerToDate} onChange={(event) => { setCustomerToDate(event.target.value); setCustomerPage(1); }} /></label>
          <label>Sort by <select value={customerSort} onChange={(event) => { setCustomerSort(event.target.value); setCustomerPage(1); }}>
            <option value="latest">Latest purchase</option>
            <option value="earliest">Earliest purchase</option>
            <option value="purchases-desc">Total purchase value: High to low</option>
            <option value="purchases-asc">Total purchase value: Low to high</option>
            <option value="orders-desc">Total orders: High to low</option>
            <option value="orders-asc">Total orders: Low to high</option>
            <option value="name-asc">Customer name: A to Z</option>
            <option value="name-desc">Customer name: Z to A</option>
          </select></label>
        </div>
        {customerError && <div className="sp-alert error" role="alert">{customerError}<button className="sp-button secondary" onClick={() => setCustomerRefreshKey((key) => key + 1)}>Try again</button></div>}
        {customerLoading ? <section className="sp-card" role="status">Loading customers…</section>
          : !customerError && !customers.length ? <section className="sp-card"><EmptyState>No customers match your orders and filters.</EmptyState></section>
            : !customerError && <section className="sp-card sp-table-wrap">
              <div className="sp-scroll"><table><thead><tr><th>Customer ID</th><th>Customer</th><th>Email</th><th>Phone</th><th>Total orders</th><th>Products purchased</th><th>Purchase value</th><th>Last order</th><th>History</th></tr></thead><tbody>
                {customers.map((customer) => <tr key={customer.customerId}>
                  <td>#{customer.customerId}</td>
                  <td><strong>{customer.customerName || 'Customer'}</strong></td>
                  <td>{customer.email || '—'}</td>
                  <td>{customer.phone || '—'}</td>
                  <td>{Number(customer.totalOrders || 0).toLocaleString()}</td>
                  <td>{Number(customer.totalQuantity || 0).toLocaleString()}</td>
                  <td><strong>{money(customer.purchaseValue)}</strong></td>
                  <td>{customer.lastOrderAt ? new Date(customer.lastOrderAt).toLocaleDateString() : '—'}</td>
                  <td><button className="sp-button secondary" onClick={() => {
                    setCustomerHistory(null);
                    setCustomerHistoryError('');
                    setCustomerHistoryPage(1);
                    setCustomerHistorySearch('');
                    setCustomerHistoryStatus('');
                    setCustomerHistoryFromDate('');
                    setCustomerHistoryToDate('');
                    setCustomerHistorySort('latest');
                    setCustomerProductPatterns(null);
                    setCustomerProductPatternsError('');
                    setCustomerDetailTab('history');
                    setSelectedCustomerId((current) => current === customer.customerId ? null : customer.customerId);
                  }}>{selectedCustomerId === customer.customerId ? 'Hide history' : 'View history'}</button></td>
                </tr>)}
              </tbody></table></div>
            </section>}
        {!customerLoading && !customerError && customerPagination.totalPages > 1 && <div className="sp-form-actions">
          <button className="sp-button secondary" disabled={customerPage <= 1} onClick={() => setCustomerPage((current) => current - 1)}>Previous</button>
          <span>Page {customerPagination.page} of {customerPagination.totalPages}</span>
          <button className="sp-button secondary" disabled={customerPage >= customerPagination.totalPages} onClick={() => setCustomerPage((current) => current + 1)}>Next</button>
        </div>}
      </>
    );
  }

  function customerSegmentsPage() {
    return (
      <>
        <div className="sp-heading"><div><span className="sp-eyebrow">Customer segments</span><h1>Customer Segments</h1><p>Customers segmented by actual purchasing behaviour from your products.</p></div></div>
        {customerSegmentsLoading ? <section className="sp-card" role="status">Loading customer segments…</section>
          : customerSegmentsError ? <div className="sp-alert error" role="alert">{customerSegmentsError}<button className="sp-button secondary" onClick={() => setCustomerSegmentsRefreshKey((key) => key + 1)}>Try again</button></div>
          : !customerSegments ? <section className="sp-card"><EmptyState>No customer segments are available.</EmptyState></section>
          : (
            <>
              <div className="sp-segment-summary">
                {Object.entries(segments).map(([key, segment]) => (
                  <div key={key} className="sp-segment-card">
                    <div className="sp-segment-head">
                      <div>
                        <h3 style={{ margin: 0, fontSize: 16 }}>{segment.label}</h3>
                        <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 12 }}>{segment.customerCount} customer{(segment.customerCount !== 1 ? 's' : '')}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 24, fontWeight: 800, color: '#064E3B' }}>{segment.percentage}%</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>of purchasing customers</div>
                      </div>
                    </div>
                    <div className="sp-segment-meta">
                      <div className="sp-segment-stat"><span>Orders</span><strong>{segment.totalOrders}</strong></div>
                      <div className="sp-segment-stat"><span>Purchase value</span><strong>{money(segment.totalPurchaseValue)}</strong></div>
                    </div>
                    <p className="sp-segment-def" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>{segment.definition}</p>
                    {segment.customers.length > 0 && (
                      <div className="sp-segment-customers">
                        <table><thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Value</th><th>Last order</th></tr></thead><tbody>
                          {segment.customers.map((c) => <tr key={c.customerId}>
                            <td><strong>{c.customerName}</strong></td>
                            <td>{c.email || '—'}</td>
                            <td>{Number(c.totalOrders || 0).toLocaleString()}</td>
                            <td>{money(c.purchaseValue)}</td>
                            <td>{c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString() : '—'}</td>
                          </tr>)}
                        </tbody></table>
                        {segment.customers.length > 5 && <p className="sp-muted" style={{ fontSize: 11, marginTop: 4 }}>Showing first 5 of {segment.customers.length} customers.</p>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="sp-muted" style={{ fontSize: 11.5, marginTop: 12 }}>
                Segments overlap by design. A customer may appear in multiple segments (e.g. repeat and high-value). High-value and frequent thresholds are data-derived (top 25% quartile), not arbitrary monetary values.
              </p>
            </>
          )
        }
        </>
      );
  }

function customerInsightsPage() {
    const overview = crmOverview;
    const ov = overview?.overview || {};
    const segments = overview?.segments || {};
    const trends = overview?.trends || {};
    const preferences = overview?.preferences || {};
    const retention = overview?.retention || {};
    const filters = overview?.filters || {};

    const applyInsightsPreset = (preset) => {
      setInsightsPreset(preset);
      if (preset !== 'custom') {
        setInsightsFromDate('');
        setInsightsToDate('');
      }
    };

    const dateLabel = filters.preset === 'custom'
      ? `${filters.fromDate || '?'} to ${filters.toDate || '?'}`
      : (filters.preset || 'last_30_days').replace(/_/g, ' ');

    return (
      <>
        <div className="sp-heading">
          <div><span className="sp-eyebrow">Customer insights</span><h1>Customer Insights</h1><p>Data-driven insights from actual order data containing your products. Period: {dateLabel}.</p></div>
          <button className="sp-button secondary" onClick={() => setInsightsRefreshKey((key) => key + 1)}><RefreshCw size={15} /> Refresh</button>
        </div>

        <div className="sp-toolbar sp-product-filters">
          <select aria-label="Date range" value={insightsPreset} onChange={(e) => applyInsightsPreset(e.target.value)}>
            <option value="today">Today</option>
            <option value="last_7_days">Last 7 days</option>
            <option value="last_30_days">Last 30 days</option>
            <option value="last_90_days">Last 90 days</option>
            <option value="this_month">This month</option>
            <option value="previous_month">Previous month</option>
            <option value="all">All time</option>
            <option value="custom">Custom range</option>
          </select>
          {insightsPreset === 'custom' && <>
            <label>From<input type="date" value={insightsFromDate} onChange={(e) => { setInsightsFromDate(e.target.value); }} /></label>
            <label>To<input type="date" value={insightsToDate} onChange={(e) => { setInsightsToDate(e.target.value); }} /></label>
          </>}
        </div>

        {crmOverviewLoading ? <section className="sp-card" role="status">Loading insights…</section>
          : crmOverviewError ? <div className="sp-alert error" role="alert">{crmOverviewError}<button className="sp-button secondary" onClick={() => setInsightsRefreshKey((key) => key + 1)}>Try again</button></div>
          : overview && (
            <>
              <div className="sp-stats sp-four">
                <Stat label="Total Customers" value={Number(ov.totalUniqueCustomers || 0).toLocaleString()} note="Purchased your products" icon={Users} />
                <Stat label="Total Orders" value={Number(ov.totalSellerSpecificCustomerOrders || 0).toLocaleString()} note="Seller-specific orders" icon={ShoppingBag} tone="blue" />
                <Stat label="Total Revenue" value={money(ov.totalPurchaseValue || 0)} note="From your products" icon={DollarSign} tone="green" />
                <Stat label="Avg Order Value" value={money(ov.averageSellerSpecificPurchaseValue || 0)} note="Per order" icon={TrendingUp} tone="purple" />
              </div>

              <div className="sp-stats sp-four" style={{ marginTop: 12 }}>
                <Stat label="New Customers" value={ov.newCustomers !== null ? Number(ov.newCustomers).toLocaleString() : 'N/A'} note={ov.newCustomers !== null ? 'First-time buyers in period' : 'Requires bounded period'} icon={UserPlus} tone={ov.newCustomers !== null ? 'green' : 'muted'} />
                <Stat label="Repeat Customers" value={Number(ov.repeatCustomers || 0).toLocaleString()} note="2+ orders in period" icon={RotateCcw} tone="blue" />
                <Stat label="Repeat Rate" value={ov.repeatPurchaseRate !== null ? `${Number(ov.repeatPurchaseRate).toFixed(2)}%` : 'N/A'} note="Repeat / Total customers" icon={RotateCcw} tone="purple" />
                <Stat label="Inactive" value={retention.customersWithNoRecentPurchase !== null ? Number(retention.customersWithNoRecentPurchase).toLocaleString() : 'N/A'} note={`No purchase ${retention.inactivityWindowDays || 30}+ days`} icon={AlertTriangle} tone={retention.customersWithNoRecentPurchase !== null ? 'red' : 'muted'} />
              </div>

              <div className="sp-stats sp-four" style={{ marginTop: 12 }}>
                <Stat label="Avg Orders/Customer" value={Number(ov.averageOrdersPerCustomer || 0).toFixed(2)} note="Per customer in period" icon={Activity} />
                <Stat label="Avg Purchase/Customer" value={money(ov.averageSellerSpecificPurchaseValue || 0)} note="Per customer in period" icon={DollarSign} tone="green" />
                <Stat label="Avg Days Between" value={retention.averageDaysBetweenPurchases !== null ? Number(retention.averageDaysBetweenPurchases).toFixed(1) : 'N/A'} note="Repeat customers only" icon={Clock} />
                <Stat label="Total Quantity" value={Number(ov.totalQuantity || 0).toLocaleString()} note="Products purchased" icon={Package} tone="blue" />
              </div>

              {preferences.categories && preferences.categories.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Category Preferences</h3>
                    <p>Categories purchased by your customers (by unique customers)</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Category</th><th>Unique Customers</th><th>Orders</th><th>Quantity</th><th>Revenue</th></tr></thead><tbody>
                    {preferences.categories.map((c) => <tr key={c.categoryId}>
                      <td><strong>{c.categoryName || 'Uncategorized'}</strong></td>
                      <td>{Number(c.uniqueCustomers || 0).toLocaleString()}</td>
                      <td>{Number(c.orders || 0).toLocaleString()}</td>
                      <td>{Number(c.quantitySold || 0).toLocaleString()}</td>
                      <td>{money(c.salesAmount || 0)}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {preferences.products && preferences.products.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Top Products by Quantity Sold</h3>
                    <p>Most purchased products from your catalog</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Product</th><th>SKU</th><th>Unique Customers</th><th>Orders</th><th>Quantity</th><th>Revenue</th></tr></thead><tbody>
                    {preferences.products.slice(0, 20).map((p) => <tr key={p.productId}>
                      <td><strong>{p.productName}</strong></td>
                      <td>{p.sku || '—'}</td>
                      <td>{Number(p.uniqueCustomers || 0).toLocaleString()}</td>
                      <td>{Number(p.orders || 0).toLocaleString()}</td>
                      <td>{Number(p.quantitySold || 0).toLocaleString()}</td>
                      <td>{money(p.salesAmount || 0)}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {trends.monthly && trends.monthly.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Monthly Customer Acquisition</h3>
                    <p>Unique customers and orders per month</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Month</th><th>Unique Customers</th><th>Orders</th></tr></thead><tbody>
                    {trends.monthly.map((m) => <tr key={m.period}>
                      <td>{m.period}</td>
                      <td>{Number(m.uniqueCustomers || 0).toLocaleString()}</td>
                      <td>{Number(m.orders || 0).toLocaleString()}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {trends.newVsRepeat?.available && trends.newVsRepeat?.monthly && trends.newVsRepeat.monthly.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>New vs Repeat Customers (Monthly)</h3>
                    <p>Monthly breakdown of new and repeat customers</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Month</th><th>New Customers</th><th>Repeat Customers</th><th>Total Unique</th></tr></thead><tbody>
                    {trends.newVsRepeat.monthly.map((m) => <tr key={m.period}>
                      <td>{m.period}</td>
                      <td>{Number(m.newCustomers || 0).toLocaleString()}</td>
                      <td>{Number(m.repeatCustomers || 0).toLocaleString()}</td>
                      <td>{Number(m.uniqueCustomers || 0).toLocaleString()}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {segments.frequentCustomers && segments.frequentCustomers.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Most Frequent Customers</h3>
                    <p>Customers with the most orders in the selected period</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Quantity</th><th>Revenue</th><th>Avg Days Between</th></tr></thead><tbody>
                    {segments.frequentCustomers.slice(0, 20).map((c) => <tr key={c.customerId}>
                      <td><strong>{c.customerName}</strong></td>
                      <td>{c.email || '—'}</td>
                      <td>{Number(c.qualifyingOrders || 0).toLocaleString()}</td>
                      <td>{Number(c.totalQuantity || 0).toLocaleString()}</td>
                      <td>{money(c.purchaseValue || 0)}</td>
                      <td>{c.avgDaysBetweenPurchases !== null ? Number(c.avgDaysBetweenPurchases).toFixed(1) : '—'}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {segments.highValueCustomers && segments.highValueCustomers.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>High-Value Customers</h3>
                    <p>Customers with the highest purchase value in the selected period</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Customer</th><th>Email</th><th>Orders</th><th>Quantity</th><th>Revenue</th></tr></thead><tbody>
                    {segments.highValueCustomers.slice(0, 20).map((c) => <tr key={c.customerId}>
                      <td><strong>{c.customerName}</strong></td>
                      <td>{c.email || '—'}</td>
                      <td>{Number(c.qualifyingOrders || 0).toLocaleString()}</td>
                      <td>{Number(c.totalQuantity || 0).toLocaleString()}</td>
                      <td>{money(c.purchaseValue || 0)}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {segments.noRecentPurchaseCustomers && segments.noRecentPurchaseCustomers.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Inactive Customers</h3>
                    <p>Customers with no qualifying purchase in the last {retention.inactivityWindowDays || 30} days (based on period end)</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>Customer</th><th>Email</th><th>Last Purchase</th><th>Total Orders</th><th>Total Revenue</th></tr></thead><tbody>
                    {segments.noRecentPurchaseCustomers.map((c) => <tr key={c.customerId}>
                      <td><strong>{c.customerName}</strong></td>
                      <td>{c.email || '—'}</td>
                      <td>{c.lastPurchaseAt ? new Date(c.lastPurchaseAt).toLocaleDateString() : '—'}</td>
                      <td>{Number(c.totalOrders || 0).toLocaleString()}</td>
                      <td>{money(c.purchaseValue || 0)}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}

              {overview.geographic && overview.geographic.length > 0 && (
                <section className="sp-card" style={{ marginTop: 16 }}>
                  <div className="sp-card-head">
                    <h3>Geographic Distribution</h3>
                    <p>Customer locations based on shipping addresses (where available)</p>
                  </div>
                  <div className="sp-scroll"><table><thead><tr><th>City</th><th>State</th><th>Customers</th><th>Orders</th><th>Revenue</th></tr></thead><tbody>
                    {overview.geographic.map((g) => <tr key={`${g.city}-${g.state}`}>
                      <td>{g.city}</td>
                      <td>{g.state}</td>
                      <td>{Number(g.customers || 0).toLocaleString()}</td>
                      <td>{Number(g.orders || 0).toLocaleString()}</td>
                      <td>{money(g.revenue || 0)}</td>
                    </tr>)}
                  </tbody></table></div>
                </section>
              )}
            </>
          )}
        {!crmOverviewLoading && !crmOverviewError && !overview && (
          <section className="sp-card">
            <EmptyState>No insights data available.</EmptyState>
          </section>
        )}
      </>
    );
  }

  function customerDetailSection() {
    const history = customerHistory?.orders || [];
    const detail = customerDetail?.customer || null;
    const summary = customerDetail?.summary || null;
    const selected = customers.find((customer) => customer.customerId === selectedCustomerId);
    return (
      <>
        {selectedCustomerId && (
          <section className="sp-card sp-module">
            <div className="sp-card-head">
              <div>
                <button className="sp-button secondary" style={{ marginRight: 8 }} onClick={() => setSelectedCustomerId(null)}><ArrowLeft size={15} /> Back to customers</button>
                <div style={{ marginTop: 6 }}>
                  <h2>{detail ? 'Customer details' : 'Customer order history'}</h2>
                  <p>{(detail?.customerName || selected?.customerName || 'Selected customer')}</p>
                </div>
              </div>
            </div>
            {customerDetailLoading ? <div role="status">Loading customer details…</div>
              : customerDetailError ? <div className="sp-alert error" role="alert">{customerDetailError}<button className="sp-button secondary" onClick={() => setCustomerDetailRefreshKey((key) => key + 1)}>Try again</button></div>
              : detail ? (
                <>
                  <div className="sp-detail-grid">
                    <div className="sp-info-card">
                      <h3>Customer information</h3>
                      <div className="sp-detail-line"><span>Customer ID</span><strong>#{detail.customerId}</strong></div>
                      <div className="sp-detail-line"><span>Name</span><strong>{detail.customerName}</strong></div>
                      <div className="sp-detail-line"><span>Email</span><strong>{detail.email || '—'}</strong></div>
                      <div className="sp-detail-line"><span>Phone</span><strong>{detail.phone || 'Not authorized / not available'}</strong></div>
                      <div className="sp-detail-line"><span>Account created</span><strong>{detail.createdAt ? new Date(detail.createdAt).toLocaleDateString() : '—'}</strong></div>
                      <p className="sp-muted">Customer is a shared marketplace account. You can only view orders that contain your products.</p>
                    </div>
                    <div className="sp-info-card">
                      <h3>Purchase summary (your products)</h3>
                      <div className="sp-detail-line"><span>Total orders</span><strong>{Number(summary?.totalOrders || 0).toLocaleString()}</strong></div>
                      <div className="sp-detail-line"><span>Total products purchased</span><strong>{Number(summary?.totalQuantity || 0).toLocaleString()}</strong></div>
                      <div className="sp-detail-line"><span>Purchase value</span><strong>{money(summary?.purchaseValue)}</strong></div>
                      <div className="sp-detail-line"><span>First order</span><strong>{summary?.firstOrderAt ? new Date(summary.firstOrderAt).toLocaleDateString() : '—'}</strong></div>
                      <div className="sp-detail-line"><span>Latest order</span><strong>{summary?.lastOrderAt ? new Date(summary.lastOrderAt).toLocaleDateString() : '—'}</strong></div>
                    </div>
                  </div>

                  <div className="sp-tab-group">
                    <button className={`sp-tab ${customerDetailTab === 'history' ? 'active' : ''}`} onClick={() => setCustomerDetailTab('history')}>Purchase History</button>
                    <button className={`sp-tab ${customerDetailTab === 'patterns' ? 'active' : ''}`} onClick={() => setCustomerDetailTab('patterns')}>Product Patterns</button>
                  </div>

                  {customerDetailTab === 'history' && (
                    <div className="sp-history-card">
                      <div className="sp-card-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8, marginBottom: 12 }}>
                        <div><h3 style={{ margin: 0, fontSize: 15 }}>Purchase history</h3><p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 12.5 }}>Orders containing your products · seller-specific items only</p></div>
                      </div>
                      <div className="sp-toolbar sp-history-filters">
                        <label className="sp-search"><Search size={16} /><input placeholder="Search order number or product name..." value={customerHistorySearch} onChange={(event) => { setCustomerHistorySearch(event.target.value); setCustomerHistoryPage(1); }} /></label>
                        <label>Status <select value={customerHistoryStatus} onChange={(event) => { setCustomerHistoryStatus(event.target.value); setCustomerHistoryPage(1); }}>
                          <option value="">All statuses</option>
                          {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => <option key={status} value={status}>{displayStatus(status)}</option>)}
                        </select></label>
                        <label>From date <input type="date" value={customerHistoryFromDate} onChange={(event) => { setCustomerHistoryFromDate(event.target.value); setCustomerHistoryPage(1); }} /></label>
                        <label>To date <input type="date" value={customerHistoryToDate} onChange={(event) => { setCustomerHistoryToDate(event.target.value); setCustomerHistoryPage(1); }} /></label>
                        <label>Sort by <select value={customerHistorySort} onChange={(event) => { setCustomerHistorySort(event.target.value); setCustomerHistoryPage(1); }}>
                          <option value="latest">Latest first</option>
                          <option value="oldest">Oldest first</option>
                          <option value="amount-desc">Amount: High to low</option>
                          <option value="amount-asc">Amount: Low to high</option>
                        </select></label>
                      </div>
                      {customerHistoryLoading ? <div role="status">Loading order history…</div>
                        : customerHistoryError ? <div className="sp-alert error" role="alert">{customerHistoryError}<button className="sp-button secondary" onClick={() => setCustomerHistoryRefreshKey((key) => key + 1)}>Try again</button></div>
                        : !history.length ? <EmptyState>No order history is available for this customer.</EmptyState>
                        : (
                          <>
                            <div className="sp-scroll"><table><thead><tr><th>Order</th><th>Date</th><th>Order status</th><th>Payment status</th><th>Your products</th><th>Seller item total</th><th>View</th></tr></thead><tbody>
                              {history.map((order) => <tr key={order.orderId}>
                                <td>#{order.orderNumber || order.orderId}</td>
                                <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
                                <td><Badge value={order.status} /></td>
                                <td><Badge value={order.paymentStatus || 'pending'} /></td>
                                <td>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(', ') || '—'}</td>
                                <td><strong>{money(order.purchaseValue)}</strong></td>
                                <td><button className="sp-button secondary" onClick={() => go('Orders', order.orderId)}>View order</button></td>
                              </tr>)}
                            </tbody></table></div>
                            {!customerHistoryLoading && !customerHistoryError && customerHistory?.pagination?.totalPages > 1 && <div className="sp-form-actions">
                              <button className="sp-button secondary" disabled={customerHistoryPage <= 1} onClick={() => setCustomerHistoryPage((current) => current - 1)}>Previous</button>
                              <span>Page {customerHistory.pagination.page} of {customerHistory.pagination.totalPages}</span>
                              <button className="sp-button secondary" disabled={customerHistoryPage >= customerHistory.pagination.totalPages} onClick={() => setCustomerHistoryPage((current) => current + 1)}>Next</button>
                            </div>}
                          </>
                        )}
                    </div>
                  )}

                  {customerDetailTab === 'patterns' && (
                    <div className="sp-history-card">
                      <div className="sp-card-head" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8, marginBottom: 12 }}>
                        <div><h3 style={{ margin: 0, fontSize: 15 }}>Product purchase patterns</h3><p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 12.5 }}>Products purchased by this customer from your catalog</p></div>
                      </div>
                      {customerProductPatternsLoading ? <div role="status">Loading product patterns…</div>
                        : customerProductPatternsError ? <div className="sp-alert error" role="alert">{customerProductPatternsError}<button className="sp-button secondary" onClick={() => setCustomerProductPatternsRefreshKey((key) => key + 1)}>Try again</button></div>
                        : !customerProductPatterns || !customerProductPatterns.productPatterns?.length ? <EmptyState>No product purchase patterns are available for this customer.</EmptyState>
                        : (
                          <>
                            <div className="sp-scroll"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Orders</th><th>Qty</th><th>Total spent</th><th>Avg price</th><th>Last purchase</th></tr></thead><tbody>
                              {customerProductPatterns.productPatterns.map((p) => <tr key={p.productId}>
                                <td><strong>{p.productName}</strong></td>
                                <td>{p.sku || '—'}</td>
                                <td>{p.categoryName || '—'}</td>
                                <td>{Number(p.orderCount || 0).toLocaleString()}</td>
                                <td>{Number(p.totalQuantity || 0).toLocaleString()}</td>
                                <td>{money(p.totalSpent)}</td>
                                <td>{money(p.averageUnitPrice)}</td>
                                <td>{p.lastPurchaseAt ? new Date(p.lastPurchaseAt).toLocaleDateString() : '—'}</td>
                              </tr>)}
                            </tbody></table></div>
                            <div className="sp-category-prefs">
                              <h4>Category preferences</h4>
                              <div className="sp-scroll"><table><thead><tr><th>Category</th><th>Orders</th><th>Qty</th><th>Total spent</th></tr></thead><tbody>
                                {customerProductPatterns.categoryPreferences.map((c) => <tr key={c.categoryId}>
                                  <td>{c.categoryName}</td>
                                  <td>{Number(c.orderCount || 0).toLocaleString()}</td>
                                  <td>{Number(c.totalQuantity || 0).toLocaleString()}</td>
                                  <td>{money(c.totalSpent)}</td>
                                </tr>)}
                              </tbody></table></div>
                            </div>
                          </>
                        )}
                    </div>
                  )}

                  <div style={{ marginTop: 16 }}>
                    <h3>CRM Notes & Follow-ups</h3>
                    <p className="sp-muted" style={{ fontSize: 12 }}>Private seller notes, interaction log, and follow-up reminders for this customer.</p>
                    <div className="sp-alert info">
                      <strong>Note:</strong> Private notes, interaction tracking, follow-up scheduling, and custom tags require database tables that do not currently exist.
                      These features are documented as a limitation. Implementing them would require adding <code>customer_notes</code>, <code>customer_interactions</code>, <code>follow_ups</code>, and <code>customer_tags</code> tables.
                    </div>
                    <div className="sp-form-grid" style={{ marginTop: 12 }}>
                      <label className="sp-form-wide"><strong>Private Notes</strong><textarea rows="4" placeholder="Add private notes about this customer (e.g., preferences, special requests, account notes)..." disabled /></label>
                    </div>
                    <div className="sp-form-grid" style={{ marginTop: 12 }}>
                      <label><strong>Schedule Follow-up</strong><input type="date" placeholder="Follow-up date" disabled /></label>
                      <label><strong>Follow-up Type</strong><select disabled><option value="">Call</option><option value="email">Email</option><option value="meeting">Meeting</option><option value="other">Other</option></select></label>
                      <label className="sp-form-wide"><strong>Follow-up Notes</strong><textarea rows="2" placeholder="Notes for this follow-up..." disabled /></label>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <strong>Interaction History</strong>
                      <div className="sp-alert info" style={{ marginTop: 8 }}>No interaction history recorded. Requires <code>customer_interactions</code> table.</div>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <strong>Follow-up Reminders</strong>
                      <div className="sp-alert info" style={{ marginTop: 8 }}>No follow-ups scheduled. Requires <code>follow_ups</code> table.</div>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <strong>Customer Tags</strong>
                      <div className="sp-alert info" style={{ marginTop: 8 }}>No custom tags. Requires <code>customer_tags</code> table.</div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="sp-scroll"><table><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Your products in order</th><th>Your purchase value</th><th>View</th></tr></thead><tbody>
                    {history.map((order) => <tr key={order.orderId}>
                      <td>#{order.orderNumber || order.orderId}</td>
                      <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
                      <td><Badge value={order.status} /></td>
                      <td>{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(', ') || '—'}</td>
                      <td><strong>{money(order.purchaseValue)}</strong></td>
                      <td><button className="sp-button secondary" onClick={() => go('Orders', order.orderId)}>View order</button></td>
                    </tr>)}
                  </tbody></table></div>
                  {!customerHistoryLoading && !customerHistoryError && customerHistory?.pagination?.totalPages > 1 && <div className="sp-form-actions">
                    <button className="sp-button secondary" disabled={customerHistoryPage <= 1} onClick={() => setCustomerHistoryPage((current) => current - 1)}>Previous</button>
                    <span>Page {customerHistory.pagination.page} of {customerHistory.pagination.totalPages}</span>
                    <button className="sp-button secondary" disabled={customerHistoryPage >= customerHistory.pagination.totalPages} onClick={() => setCustomerHistoryPage((current) => current + 1)}>Next</button>
                  </div>}
                </>
              )}
          </section>
        )}
      </>
    );
  }

  function profilePage() {
    return <>
      <div className="sp-heading"><div><span className="sp-eyebrow">Business details</span><h1>Business Profile</h1><p>Update seller details supported by your existing account records.</p></div><Badge value={profile?.sellerStatus || 'approved'} /></div>
      <form className="sp-card sp-product-form" onSubmit={saveProfile}><h2>Seller information</h2><div className="sp-form-grid">
        <label>Account holder<input required maxLength="150" value={profileForm.userName} onChange={(event) => setProfileForm({ ...profileForm, userName: event.target.value })} /></label>
        <label>Business name<input required maxLength="150" value={profileForm.businessName} onChange={(event) => setProfileForm({ ...profileForm, businessName: event.target.value })} /></label>
        <label>Email<input value={profile?.email || ''} readOnly /></label>
        <label>Phone<input maxLength="15" value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} /></label>
        <label>GST number<input maxLength="20" value={profileForm.gstNumber} onChange={(event) => setProfileForm({ ...profileForm, gstNumber: event.target.value })} /></label>
        <label className="sp-form-wide">Business address<textarea rows="4" maxLength="10000" value={profileForm.businessAddress} onChange={(event) => setProfileForm({ ...profileForm, businessAddress: event.target.value })} /></label>
      </div><div className="sp-form-actions"><button className="sp-button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div></form>
    </>;
  }

  function analyticsPage() {
    const a = sellerAnalytics;
    const sales = a?.sales || {};
    const ordersA = a?.orders || {};
    const productsA = a?.products || {};
    const categoriesA = a?.categories || {};
    const inventoryA = a?.inventory || {};
    const customersA = a?.customers || {};
    const kpis = a?.kpis || {};
    const defs = a?.kpiDefinitions || {};
    const trendData = (sales.daily || []).map((r) => ({ period: r.period, sales: Number(r.sales || 0), orders: Number(r.orders || 0), units: Number(r.units || 0), completedSales: Number(r.completedSales || 0) }));
    const statusData = Array.isArray(ordersA.statusBreakdown) ? ordersA.statusBreakdown : [];
    const bestProducts = Array.isArray(productsA.bestSelling) ? productsA.bestSelling : [];
    const lowProducts = Array.isArray(productsA.lowestSelling) ? productsA.lowestSelling : [];
    const lowStockList = Array.isArray(productsA.lowStock) ? productsA.lowStock : [];
    const outStockList = Array.isArray(productsA.outOfStock) ? productsA.outOfStock : [];
    const catItems = Array.isArray(categoriesA.items) ? categoriesA.items : [];
    const movementTrend = Array.isArray(inventoryA.movementTrend) ? inventoryA.movementTrend : [];
    const custTrend = Array.isArray(customersA.trend) ? customersA.trend : [];

    const fmtPct = (v) => (v === null || v === undefined ? 'N/A' : `${Number(v).toFixed(2)}%`);
    const fmtGrowth = (g) => {
      if (!g || g.salesGrowthPercent === null || g.salesGrowthPercent === undefined) return g?.baseline === 'unavailable' ? 'N/A (no bounded baseline)' : 'N/A (no previous baseline)';
      const n = Number(g.salesGrowthPercent);
      return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
    };
    const applyPreset = (preset) => { setReportPreset(preset); setReportPage(1); if (preset !== 'custom') { setReportFromDate(''); setReportToDate(''); } };

    const maxStatusOrders = Math.max(1, ...statusData.map((r) => Number(r.orders || 0)));
    const maxProdSales = Math.max(1, ...bestProducts.map((r) => Number(r.salesAmount || 0)));
    const maxCatSales = Math.max(1, ...catItems.map((r) => Number(r.salesAmount || 0)));
    const maxMove = Math.max(1, ...movementTrend.map((r) => Math.max(Number(r.stockIn || 0), Number(r.stockOut || 0), Number(r.adjustments || 0))));

    const dateLabel = a?.filters ? (a.filters.preset === 'custom' ? `${a.filters.fromDate || '?'} to ${a.filters.toDate || '?'}` : (a.filters.preset || 'all').replace(/_/g, ' ')) : reportPreset.replace(/_/g, ' ');

    return <>
      <div className="sp-heading">
        <div><span className="sp-eyebrow">Performance analytics</span><h1>Seller Performance Analytics</h1><p>Seller-attributed metrics calculated from actual MySQL records (seller-owned order items only). Period: {dateLabel}.</p></div>
        <button className="sp-button secondary" onClick={() => setReportRefreshKey((k) => k + 1)}><RefreshCw size={15} /> Refresh</button>
      </div>

      <section className="sp-card sp-table-wrap" style={{ marginBottom: 16 }}>
        <div className="sp-toolbar sp-product-filters">
          <select aria-label="Date range" value={reportPreset} onChange={(e) => applyPreset(e.target.value)}>
            <option value="today">Today</option>
            <option value="last_7_days">Last 7 days</option>
            <option value="last_30_days">Last 30 days</option>
            <option value="last_90_days">Last 90 days</option>
            <option value="this_month">This month</option>
            <option value="previous_month">Previous month</option>
            <option value="all">All time</option>
            <option value="custom">Custom range</option>
          </select>
          {reportPreset === 'custom' && <>
            <label>From<input type="date" value={reportFromDate} onChange={(e) => { setReportFromDate(e.target.value); setReportPage(1); }} /></label>
            <label>To<input type="date" value={reportToDate} onChange={(e) => { setReportToDate(e.target.value); setReportPage(1); }} /></label>
          </>}
          <label>History sort<select aria-label="Sort history" value={reportSort} onChange={(e) => { setReportSort(e.target.value); setReportPage(1); }}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Amount: high to low</option>
            <option value="amount-asc">Amount: low to high</option>
            <option value="status-asc">Status: A-Z</option>
            <option value="status-desc">Status: Z-A</option>
            <option value="product-asc">Product: A-Z</option>
            <option value="product-desc">Product: Z-A</option>
          </select></label>
        </div>
        <p className="sp-muted" style={{ marginTop: 8 }}>Sales use seller-owned line totals (order_items × products.seller_id). Gross sales exclude cancelled orders where stated; completed sales = delivered. Multi-seller orders are attributed per seller item only. No demo data; empty periods show zero/empty states.</p>
      </section>

      {analyticsError && <div className="sp-alert error" role="alert" style={{ marginBottom: 16 }}><strong>Failed to load analytics:</strong> {analyticsError} <button className="sp-button secondary" onClick={() => setReportRefreshKey((k) => k + 1)}>Try again</button></div>}
      {analyticsLoading && !a ? (
        <section className="sp-card" role="status"><div className="sp-empty" style={{ padding: 32 }}>Loading analytics…</div></section>
      ) : a && (
        <>
          <section className="sp-stats sp-dashboard-kpis" aria-label="Summary KPIs">
            <Stat label="Total Sales (non-cancelled)" value={money(kpis.totalSales)} note={defs.totalSales || 'Seller-owned non-cancelled line totals'} icon={DollarSign} tone="green" />
            <Stat label="Completed Sales (delivered)" value={money(sales.completedSales)} note={defs.completedSales || 'Delivered seller line totals'} icon={Check} tone="blue" />
            <Stat label="Total Orders" value={Number(kpis.totalOrders || 0).toLocaleString()} note="Distinct seller-involved orders" icon={ShoppingCart} tone="blue" />
            <Stat label="Units Sold" value={Number(kpis.unitsSold || 0).toLocaleString()} note="All seller order-item quantities in period" icon={Package} tone="purple" />
            <Stat label="Average Order Value" value={kpis.averageOrderValue === null ? 'N/A' : money(kpis.averageOrderValue)} note="Non-cancelled sales / distinct orders" icon={BarChart3} tone="green" />
            <Stat label="Delivered Orders" value={Number(kpis.deliveredOrders || 0).toLocaleString()} note="Orders with delivered status" icon={Truck} tone="green" />
            <Stat label="Available Inventory" value={Number(kpis.availableInventory || 0).toLocaleString()} note="Current snapshot (all seller products)" icon={Box} tone="blue" />
            <Stat label="Low-Stock Products" value={Number(kpis.lowStockProducts || 0).toLocaleString()} note="Current: >0 and <= alert threshold" icon={AlertTriangle} tone="orange" />
          </section>

          <section className="sp-stats sp-dashboard-kpis" aria-label="Sales and growth" style={{ marginTop: 12 }}>
            <Stat label="Gross Sales (all statuses)" value={money(sales.grossSales)} note="Includes cancelled lines (period)" icon={DollarSign} tone="" />
            <Stat label="Completed Sales (delivered)" value={money(sales.completedSales)} note="Delivered seller line totals" icon={Check} tone="green" />
            <Stat label="Pending Sales" value={money(sales.pendingSales)} note="Orders with pending status" icon={Clock} tone="orange" />
            <Stat label="Cancelled Sales" value={money(sales.cancelledSales)} note="Cancelled seller line totals" icon={XCircle} tone="red" />
            <Stat label="Refunded Sales" value={money(sales.refundedSales)} note="Customer payments refunded" icon={RotateCcw} tone="red" />
            <Stat label="Sales Growth" value={fmtGrowth(sales.growth)} note={sales.growth?.baseline === 'equivalent_previous_period' ? `vs ${sales.growth.baselineFrom}–${sales.growth.baselineTo}` : 'Equivalent previous period unavailable'} icon={Activity} tone="purple" />
            <Stat label="Order Completion Rate" value={fmtPct(kpis.completionRate)} note="Delivered / all seller-involved orders" icon={Check} tone="green" />
            <Stat label="Order Cancellation Rate" value={fmtPct(kpis.cancellationRate)} note="Cancelled / all seller-involved orders" icon={XCircle} tone="orange" />
          </section>

          <div className="sp-dashboard-grid" style={{ marginTop: 16 }}>
            <section className="sp-card sp-dashboard-card">
              <div className="sp-card-head"><div><h2>Sales trend (daily)</h2><p>Non-cancelled seller sales and orders per day in selected period</p></div></div>
              <SellerTrendChart data={trendData} metric="sales" period="daily" />
            </section>
            <section className="sp-card">
              <div className="sp-card-head"><div><h2>Order status (chart)</h2><p>Distinct seller-involved orders by status</p></div></div>
              {!statusData.some((r) => Number(r.orders || 0) > 0) ? <EmptyState>No order status data for the selected period.</EmptyState> : (
                <div className="sp-dashboard-category-list" aria-label="Order status chart">
                  {statusData.map((row) => (
                    <div className="sp-dashboard-category" key={row.status}>
                      <div><strong>{displayStatus(row.status)}</strong><span>{Number(row.orders || 0).toLocaleString()} orders · {money(row.sales)}</span></div>
                      <div className="sp-dashboard-progress" role="img" aria-label={`${row.status}: ${row.orders} orders`}><span style={{ width: `${Math.max(2, (Number(row.orders || 0) / maxStatusOrders) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="sp-dashboard-grid" style={{ marginTop: 16 }}>
            <section className="sp-card">
              <div className="sp-card-head"><div><h2>Product performance (chart)</h2><p>Best-selling products by non-cancelled sales (top 10)</p></div></div>
              {!bestProducts.length || !bestProducts.some((r) => Number(r.salesAmount || 0) > 0 || Number(r.unitsSold || 0) > 0) ? <EmptyState>No product sales in the selected period.</EmptyState> : (
                <div className="sp-dashboard-category-list" aria-label="Product performance chart">
                  {bestProducts.slice(0, 8).map((row) => (
                    <div className="sp-dashboard-category" key={row.productId}>
                      <div><strong>{row.productName || 'Product'}</strong><span>{money(row.salesAmount)} · {Number(row.unitsSold || 0).toLocaleString()} units</span></div>
                      <div className="sp-dashboard-progress" role="img" aria-label={`${row.productName}: ${money(row.salesAmount)}`}><span style={{ width: `${Math.max(2, (Number(row.salesAmount || 0) / maxProdSales) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="sp-card">
              <div className="sp-card-head"><div><h2>Category performance (chart)</h2><p>Non-cancelled sales contribution by category</p></div></div>
              {!catItems.length ? <EmptyState>No category sales in the selected period.</EmptyState> : (
                <div className="sp-dashboard-category-list" aria-label="Category performance chart">
                  {catItems.map((row) => (
                    <div className="sp-dashboard-category" key={String(row.categoryId || row.categoryName)}>
                      <div><strong>{row.categoryName || 'Uncategorized'}</strong><span>{money(row.salesAmount)} · {Number(row.contributionPercent || 0).toFixed(2)}%</span></div>
                      <div className="sp-dashboard-progress" role="img" aria-label={`${row.categoryName}: ${money(row.salesAmount)}`}><span style={{ width: `${Math.max(2, (Number(row.salesAmount || 0) / maxCatSales) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="sp-dashboard-grid" style={{ marginTop: 16 }}>
            <section className="sp-card">
              <div className="sp-card-head"><div><h2>Inventory movement (chart)</h2><p>Stock in/out/adjustments in selected period (from stock_movements)</p></div></div>
              {!movementTrend.length ? <EmptyState>No stock movement records in the selected period.</EmptyState> : (
                <div className="sp-dashboard-category-list" aria-label="Inventory movement chart">
                  {movementTrend.map((row) => (
                    <div className="sp-dashboard-category" key={String(row.period)}>
                      <div><strong>{new Date(`${String(row.period).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</strong><span>In {Number(row.stockIn || 0)} · Out {Number(row.stockOut || 0)} · Adj {Number(row.adjustments || 0)}</span></div>
                      <div className="sp-dashboard-progress" role="img" aria-label={`Movement ${row.period}`}><span style={{ width: `${Math.max(2, (Math.max(Number(row.stockIn || 0), Number(row.stockOut || 0), Number(row.adjustments || 0)) / maxMove) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="sp-card sp-table-wrap">
              <div className="sp-card-head"><div><h2>Inventory performance</h2><p>Current snapshot; movements filtered by period</p></div></div>
              <div className="sp-scroll"><table>
                <thead><tr><th>Metric</th><th>Value</th></tr></thead>
                <tbody>
                  <tr><td>Total Listed Products</td><td><strong>{Number(inventoryA.totalListedProducts || 0).toLocaleString()}</strong></td></tr>
                  <tr><td>Available Stock (units)</td><td>{Number(inventoryA.availableStock || 0).toLocaleString()}</td></tr>
                  <tr><td>Reserved Stock (units)</td><td>{Number(inventoryA.reservedStock || 0).toLocaleString()}</td></tr>
                  <tr><td>Low-Stock Products</td><td>{Number(inventoryA.lowStockProducts || 0).toLocaleString()}</td></tr>
                  <tr><td>Out-of-Stock Products</td><td>{Number(inventoryA.outOfStockProducts || 0).toLocaleString()}</td></tr>
                  <tr><td>Stock In (period)</td><td>{Number(inventoryA.stockIn || 0).toLocaleString()}</td></tr>
                  <tr><td>Stock Out (period)</td><td>{Number(inventoryA.stockOut || 0).toLocaleString()}</td></tr>
                  <tr><td>Adjustments (period, abs qty)</td><td>{Number(inventoryA.adjustments || 0).toLocaleString()}</td></tr>
                </tbody>
              </table></div>
            </section>
          </div>

          <div className="sp-dashboard-grid" style={{ marginTop: 16 }}>
            <section className="sp-card sp-table-wrap">
              <div className="sp-card-head"><div><h2>Customer performance</h2><p>Seller-attributed customers in selected period (no PII beyond aggregate counts)</p></div></div>
              <div className="sp-scroll"><table>
                <thead><tr><th>Metric</th><th>Value</th></tr></thead>
                <tbody>
                  <tr><td>Unique Customers</td><td><strong>{Number(customersA.uniqueCustomers || 0).toLocaleString()}</strong></td></tr>
                  <tr><td>Repeat Customers (≥2 orders)</td><td>{Number(customersA.repeatCustomers || 0).toLocaleString()}</td></tr>
                  <tr><td>Orders per Customer (avg)</td><td>{Number(customersA.ordersPerCustomer || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td></tr>
                </tbody>
              </table></div>
              {!custTrend.length ? <p className="sp-muted" style={{ marginTop: 8 }}>No customer purchase trend data for the selected period.</p> : (
                <div className="sp-dashboard-category-list" style={{ marginTop: 12 }} aria-label="Customer purchase trend">
                  {custTrend.slice(-14).map((row) => (
                    <div className="sp-dashboard-category" key={String(row.period)}>
                      <div><strong>{new Date(`${String(row.period).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</strong><span>{Number(row.customers || 0)} customers · {Number(row.orders || 0)} orders</span></div>
                      <div className="sp-dashboard-progress"><span style={{ width: `${Math.max(2, (Number(row.orders || 0) / Math.max(1, ...custTrend.map((r) => Number(r.orders || 0)))) * 100)}%` }} /></div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="sp-card sp-table-wrap">
              <div className="sp-card-head"><div><h2>Order performance</h2><p>All seller-involved orders in period (eligible for rates)</p></div></div>
              <div className="sp-scroll"><table>
                <thead><tr><th>Status</th><th>Orders</th><th>Gross Sales</th><th>Non-cancelled Sales</th></tr></thead>
                <tbody>
                  {statusData.map((row) => (
                    <tr key={row.status}><td><Badge value={row.status} /></td><td>{Number(row.orders || 0).toLocaleString()}</td><td>{money(row.grossSales)}</td><td>{money(row.sales)}</td></tr>
                  ))}
                </tbody>
              </table></div>
              <p className="sp-muted" style={{ marginTop: 8 }}>Completion rate: {fmtPct(kpis.completionRate)}. Cancellation rate: {fmtPct(kpis.cancellationRate)}. Eligible orders: {Number(ordersA.eligibleOrders || 0).toLocaleString()}.</p>
            </section>
          </div>

          <section className="sp-card sp-table-wrap" style={{ marginTop: 16 }}>
            <div className="sp-card-head"><div><h2>Seller earnings breakdown</h2><p>Sales vs customer payments vs seller payouts, from actual records.</p></div></div>
            <div className="sp-stats sp-four">
              <Stat label="Seller Sales" value={money(sales.nonCancelledSales)} note="Seller-attributed order item totals (non-cancelled)" icon={DollarSign} tone="green" />
              <Stat label="Customer Payments" value={money(paymentSummary?.successfulAmount || 0)} note="Successful payments matched to your items" icon={ShoppingCart} tone="blue" />
              <Stat label="Seller Earnings" value={money(payouts?.totalEarnings || 0)} note="Net earnings from seller payout records" icon={Wallet} tone="green" />
              <Stat label="Seller Payouts Paid" value={money(payouts?.paidPayout || 0)} note="Payouts with paid status" icon={Check} tone="green" />
            </div>
            <div className="sp-scroll"><table>
              <thead><tr><th>Metric</th><th>Amount</th><th>Source</th><th>Definition</th></tr></thead>
              <tbody>
                <tr><td><strong>Gross Sales</strong></td><td>{money(sales.grossSales)}</td><td>order_items × products</td><td>All seller line totals, all order statuses</td></tr>
                <tr><td><strong>Non-cancelled Sales</strong></td><td>{money(sales.nonCancelledSales)}</td><td>order_items × products</td><td>Seller line totals where order_status is not cancelled</td></tr>
                <tr><td><strong>Completed Sales</strong></td><td>{money(sales.completedSales)}</td><td>order_items × products</td><td>Seller line totals where order_status = delivered</td></tr>
                <tr><td><strong>Pending Sales</strong></td><td>{money(sales.pendingSales)}</td><td>order_items × products</td><td>Seller line totals where order_status = pending</td></tr>
                <tr><td><strong>Cancelled Sales</strong></td><td>{money(sales.cancelledSales)}</td><td>order_items × products</td><td>Seller line totals where order_status = cancelled</td></tr>
                <tr><td><strong>Refunded Sales</strong></td><td>{money(sales.refundedSales)}</td><td>payments</td><td>Customer payments with payment_status = refunded</td></tr>
                <tr><td><strong>Customer Payments</strong></td><td>{money(paymentSummary?.successfulAmount || 0)}</td><td>payments</td><td>Successful customer payments matched to your items</td></tr>
                <tr><td><strong>Total Recorded Earnings</strong></td><td>{money(payouts?.totalEarnings || 0)}</td><td>seller_payouts</td><td>Sum of net_amount from seller payout records</td></tr>
                <tr><td><strong>Paid Payouts</strong></td><td>{money(payouts?.paidPayout || 0)}</td><td>seller_payouts</td><td>Payouts with paid status</td></tr>
                <tr><td><strong>Pending Payouts</strong></td><td>{money(payouts?.pendingPayout || 0)}</td><td>seller_payouts</td><td>Payouts pending processing</td></tr>
                <tr><td><strong>Processing Payouts</strong></td><td>{money(payouts?.processingPayout || 0)}</td><td>seller_payouts</td><td>Payouts being processed</td></tr>
              </tbody>
            </table></div>
            <p className="sp-muted" style={{ marginTop: 8 }}>Commission rates, platform fees, tax deductions and net earnings are not calculated or inferred — values are reported exactly as stored in seller_payouts. Customer payments are not treated as seller payouts.</p>
          </section>

          <div className="sp-dashboard-grid" style={{ marginTop: 16 }}>
            <section className="sp-card sp-table-wrap">
              <div className="sp-card-head"><div><h2>Product performance table</h2><p>Best-selling (by units) and lowest-selling products (period, seller-owned)</p></div></div>
              <div className="sp-scroll"><table>
                <thead><tr><th>Product</th><th>SKU</th><th>Units Sold</th><th>Sales Amount</th><th>Latest Sale</th><th>Orders</th><th>Stock</th><th>Stock State</th></tr></thead>
                <tbody>
                  {[...bestProducts.slice(0, 5), ...lowProducts.slice(0, 5).filter((p) => !bestProducts.slice(0, 5).some((b) => b.productId === p.productId))].map((row) => (
                    <tr key={`pp-${row.productId}`}>
                      <td><strong>{row.productName || '—'}</strong></td>
                      <td>{row.sku || '—'}</td>
                      <td>{Number(row.unitsSold || 0).toLocaleString()}</td>
                      <td>{money(row.salesAmount)}</td>
                      <td>{row.latestSaleDate ? new Date(row.latestSaleDate).toLocaleDateString() : '—'}</td>
                      <td>{Number(row.ordersCount || 0).toLocaleString()}</td>
                      <td>{Number(row.availableStock || 0).toLocaleString()}</td>
                      <td><Badge value={Number(row.availableStock || 0) <= 0 ? 'out-of-stock' : (Number(row.availableStock || 0) <= Number(row.lowStockAlert || 0) ? 'low-stock' : 'active')} /></td>
                    </tr>
                  ))}
                  {!bestProducts.length && !lowProducts.length && <tr><td colSpan="8"><EmptyState>No product performance data.</EmptyState></td></tr>}
                </tbody>
              </table></div>
              {(lowStockList.length > 0 || outStockList.length > 0) && <p className="sp-muted" style={{ marginTop: 8 }}>Low stock: {lowStockList.length.toLocaleString()} product(s). Out of stock: {outStockList.length.toLocaleString()} product(s) (current snapshot).</p>}
            </section>
            <section className="sp-card sp-table-wrap">
              <div className="sp-card-head"><div><h2>Category performance table</h2><p>Period sales, units, orders and contribution (amount-based)</p></div></div>
              {!catItems.length ? <EmptyState>No category performance data for the selected period.</EmptyState> : (
                <div className="sp-scroll"><table>
                  <thead><tr><th>Category</th><th>Products Sold</th><th>Units Sold</th><th>Orders</th><th>Sales Amount</th><th>Contribution %</th></tr></thead>
                  <tbody>{catItems.map((row) => (
                    <tr key={String(row.categoryId || row.categoryName)}>
                      <td><strong>{row.categoryName || 'Uncategorized'}</strong></td>
                      <td>{Number(row.productsSold || 0).toLocaleString()}</td>
                      <td>{Number(row.unitsSold || 0).toLocaleString()}</td>
                      <td>{Number(row.orders || 0).toLocaleString()}</td>
                      <td>{money(row.salesAmount)}</td>
                      <td>{Number(row.contributionPercent || 0).toFixed(2)}%</td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </section>
          </div>

          <section className="sp-card" style={{ marginTop: 16 }}>
            <div className="sp-card-head"><div><h2>Business KPI definitions</h2><p>Calculation methodology (seller-attributed, read-only)</p></div></div>
            <div className="sp-scroll"><table>
              <thead><tr><th>KPI</th><th>Definition</th></tr></thead>
              <tbody>
                {Object.entries(defs).map(([key, value]) => (
                  <tr key={key}><td><strong>{key}</strong></td><td>{String(value)}</td></tr>
                ))}
                {!Object.keys(defs).length && <tr><td colSpan="2"><EmptyState>KPI definitions unavailable.</EmptyState></td></tr>}
              </tbody>
            </table></div>
          </section>
        </>
      )}

      <section className="sp-card sp-table-wrap" style={{ marginTop: 16 }}>
        <div className="sp-card-head"><div><h2>Order history</h2><p>Seller-owned order items from actual records (paginated, uses selected period and history sort)</p></div></div>
        {historyError && <div className="sp-alert error" role="alert" style={{ marginBottom: 12 }}><strong>Failed to load order history:</strong> {historyError} <button className="sp-button secondary" onClick={() => setReportRefreshKey((k) => k + 1)}>Try again</button></div>}
        {historyLoading ? (
          <div className="sp-empty" role="status" style={{ padding: 32 }}>Loading order history…</div>
        ) : !historyError && !historyRows.length ? (
          <EmptyState>No order history records found for the selected period.</EmptyState>
        ) : !historyError && (
          <>
            <div className="sp-scroll"><table>
              <thead><tr><th>Order ID</th><th>Order No.</th><th>Order Date</th><th>Product</th><th>SKU</th><th>Qty</th><th>Unit Price</th><th>Line Total</th><th>Order Status</th><th>Delivery Status</th></tr></thead>
              <tbody>{historyRows.map((item) => (
                <tr key={item.itemId}>
                  <td>#{item.orderId}</td>
                  <td>{item.orderNumber || '—'}</td>
                  <td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}</td>
                  <td>{item.productName || '—'}</td>
                  <td>{item.sku || '—'}</td>
                  <td>{Number(item.quantity || 0).toLocaleString()}</td>
                  <td>{money(item.unitPrice)}</td>
                  <td><strong>{money(item.lineTotal)}</strong></td>
                  <td><Badge value={item.status} /></td>
                  <td><Badge value={item.deliveryStatus || 'pending'} /></td>
                </tr>
              ))}</tbody>
            </table></div>
            {historyPagination.totalPages > 1 && (
              <div className="sp-form-actions" style={{ marginTop: 12 }}>
                <button className="sp-button secondary" disabled={reportPage <= 1 || historyLoading} onClick={() => setReportPage((p) => Math.max(1, p - 1))}>Previous</button>
                <span>Page {historyPagination.page} of {historyPagination.totalPages} · {Number(historyPagination.total || 0).toLocaleString()} items</span>
                <button className="sp-button secondary" disabled={reportPage >= historyPagination.totalPages || historyLoading} onClick={() => setReportPage((p) => Math.min(historyPagination.totalPages, p + 1))}>Next</button>
              </div>
            )}
          </>
        )}
      </section>
    </>;
  }

  function payoutsPage() {
    const summary = paymentSummary || {};
    const payoutStatusLabels = {
      pending: 'Pending',
      processing: 'Processing',
      paid: 'Paid',
      failed: 'Failed',
    };
    const paymentStatusLabels = {
      pending: 'Pending',
      success: 'Success',
      failed: 'Failed',
      refunded: 'Refunded',
    };
    const paymentMethodLabels = {
      razorpay: 'Razorpay',
      upi: 'UPI',
      card: 'Card',
      netbanking: 'Net Banking',
      cod: 'Cash on Delivery',
    };

    return <>
      <div className="sp-heading"><div><span className="sp-eyebrow">Payments & Payouts</span><h1>Payouts</h1><p>Customer payment transactions and seller payout records from actual MySQL records.</p></div><button className="sp-button secondary" onClick={() => { setPaymentRefreshKey(k => k + 1); setPayoutRefreshKey(k => k + 1); }}><RefreshCw size={15} /> Refresh</button></div>

      {paymentError && <div className={`sp-alert ${paymentError ? 'error' : 'success'}`} role={paymentError ? 'alert' : 'status'}>{paymentError}</div>}
      {payoutError && <div className={`sp-alert ${payoutError ? 'error' : 'success'}`} role={payoutError ? 'alert' : 'status'}>{payoutError}</div>}

      <section className="sp-card sp-table-wrap" style={{ marginBottom: 24 }}>
        <div className="sp-card-head"><div><h2>Payment Summary</h2><p>Customer payment transactions for orders containing your products.</p></div></div>
        <div className="sp-stats sp-four">
          <Stat label="Total Transactions" value={Number(summary.totalTransactions || 0).toLocaleString()} note="Payment records matched to your items" icon={ShoppingCart} tone="blue" />
          <Stat label="Successful Payments" value={Number(summary.successfulPayments || 0).toLocaleString()} note={money(summary.successfulAmount || 0)} icon={Check} tone="green" />
          <Stat label="Pending Payments" value={Number(summary.pendingPayments || 0).toLocaleString()} note="Awaiting payment confirmation" icon={Clock} tone="orange" />
          <Stat label="Failed Payments" value={Number(summary.failedPayments || 0).toLocaleString()} note="Failed transactions" icon={XCircle} tone="red" />
          <Stat label="Refunded Payments" value={Number(summary.refundedPayments || 0).toLocaleString()} note={money(summary.refundedAmount || 0)} icon={AlertTriangle} tone="red" />
        </div>
        <p className="sp-muted" style={{ marginTop: 12 }}><strong>Note:</strong> Payment amounts are order-level totals from the payments table. For multi-seller orders, the full order payment amount is shown; seller earnings are calculated separately in Sales &amp; Earnings.</p>
      </section>

      <section className="sp-card sp-table-wrap" style={{ marginBottom: 24 }}>
        <div className="sp-card-head"><div><h2>Payment Transactions</h2><p>Payment records for orders containing your products.</p></div></div>
        <div className="sp-toolbar">
          <label className="sp-search"><Search size={16} /><input placeholder="Search by order number or transaction ID..." value={paymentSearch} onChange={(event) => { setPaymentSearch(event.target.value); setPaymentPage(1); }} /></label>
          <label className="sp-search"><Search size={16} /><input placeholder="Search by transaction ID..." value={paymentTxnSearch} onChange={(event) => { setPaymentTxnSearch(event.target.value); setPaymentPage(1); }} /></label>
          <label>Status<select value={paymentStatusFilter} onChange={(event) => { setPaymentStatusFilter(event.target.value); setPaymentPage(1); }}>
            <option value="">All statuses</option>
            {['pending', 'success', 'failed', 'refunded'].map((s) => <option key={s} value={s}>{paymentStatusLabels[s]}</option>)}
          </select></label>
          <label>Method<select value={paymentMethodFilter} onChange={(event) => { setPaymentMethodFilter(event.target.value); setPaymentPage(1); }}>
            <option value="">All methods</option>
            {['razorpay', 'upi', 'card', 'netbanking', 'cod'].map((m) => <option key={m} value={m}>{paymentMethodLabels[m]}</option>)}
          </select></label>
          <label>From<input type="date" value={paymentFromDate} onChange={(event) => { setPaymentFromDate(event.target.value); setPaymentPage(1); }} /></label>
          <label>To<input type="date" value={paymentToDate} onChange={(event) => { setPaymentToDate(event.target.value); setPaymentPage(1); }} /></label>
        </div>
        {paymentLoading ? <section className="sp-card" role="status">Loading payments…</section>
          : !paymentError && !paymentRows.length ? <section className="sp-card"><EmptyState>No payment transactions match your filters.</EmptyState></section>
          : !paymentError && <section className="sp-card sp-table-wrap"><div className="sp-scroll"><table>
            <thead><tr><th>Order</th><th>Transaction ID</th><th>Method</th><th>Amount</th><th>Status</th><th>Payment Date</th></tr></thead>
            <tbody>{paymentRows.map((payment) => <tr key={payment.id}>
              <td>#{payment.orderNumber || payment.orderId}</td>
              <td>{payment.transactionId || '—'}</td>
              <td>{paymentMethodLabels[payment.paymentMethod] || payment.paymentMethod}</td>
              <td><strong>{money(payment.amount)}</strong> {payment.currency || 'INR'}</td>
              <td><Badge value={paymentStatusLabels[payment.status] || payment.status} /></td>
              <td>{payment.paidAt ? new Date(payment.paidAt).toLocaleString() : (payment.createdAt ? new Date(payment.createdAt).toLocaleString() : '—')}</td>
            </tr>)}</tbody>
          </table></div></section>}
          {!paymentLoading && !paymentError && paymentPagination.totalPages > 1 && <div className="sp-form-actions">
            <button className="sp-button secondary" disabled={paymentPage <= 1} onClick={() => setPaymentPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span>Page {paymentPagination.page} of {paymentPagination.totalPages} · {paymentPagination.total} items</span>
            <button className="sp-button secondary" disabled={paymentPage >= paymentPagination.totalPages} onClick={() => setPaymentPage((current) => Math.min(paymentPagination.totalPages, current + 1))}>Next</button>
          </div>}
      </section>

      <section className="sp-card sp-table-wrap">
        <div className="sp-card-head"><div><h2>Seller Payouts</h2><p>Seller payout and settlement records.</p></div></div>
        <div className="sp-toolbar">
          <label>Status<select value={payoutStatusFilter} onChange={(event) => { setPayoutStatusFilter(event.target.value); setPayoutPage(1); }}>
            <option value="">All statuses</option>
            {['pending', 'processing', 'paid', 'failed'].map((s) => <option key={s} value={s}>{payoutStatusLabels[s]}</option>)}
          </select></label>
        </div>
        {payoutLoading ? <section className="sp-card" role="status">Loading payouts…</section>
          : !payoutError && !payoutRows.length ? <section className="sp-card"><EmptyState>No payout records found for the selected filters.</EmptyState></section>
          : !payoutError && <section className="sp-card sp-table-wrap"><div className="sp-scroll"><table>
            <thead><tr><th>Payout ID</th><th>Order</th><th>Gross Amount</th><th>Commission</th><th>Net Amount</th><th>Status</th><th>Reference</th><th>Paid At</th></tr></thead>
            <tbody>{payoutRows.map((payout) => <tr key={payout.id}>
              <td>#{payout.id}</td>
              <td>{payout.orderNumber || '—'}</td>
              <td>{money(payout.grossAmount)}</td>
              <td>{money(payout.commissionAmount || 0)}</td>
              <td><strong>{money(payout.netAmount)}</strong></td>
              <td><Badge value={payoutStatusLabels[payout.status] || payout.status} /></td>
              <td>{payout.payoutReference || '—'}</td>
              <td>{payout.paidAt ? new Date(payout.paidAt).toLocaleString() : '—'}</td>
            </tr>)}</tbody>
          </table></div></section>}
          {!payoutLoading && !payoutError && payoutPagination.totalPages > 1 && <div className="sp-form-actions">
            <button className="sp-button secondary" disabled={payoutPage <= 1} onClick={() => setPayoutPage((current) => Math.max(1, current - 1))}>Previous</button>
            <span>Page {payoutPagination.page} of {payoutPagination.totalPages} · {payoutPagination.total} items</span>
            <button className="sp-button secondary" disabled={payoutPage >= payoutPagination.totalPages} onClick={() => setPayoutPage((current) => Math.min(payoutPagination.totalPages, current + 1))}>Next</button>
          </div>}
      </section>
    </>;
  }

  function otherPage() {
    const labels = {
      'AI Tools': 'AI services are not configured for this seller account.',
      Customers: 'Customer details are only shown on orders that contain your products.',
      Reviews: 'No reviews table or seller reviews API is available in the existing schema.',
      Notifications: 'Seller notifications are not configured.',
      Settings: 'Seller settings are not available in the existing schema.',
      'Bulk Pricing': 'Bulk price tiers are not supported by the existing product schema.',
    };
    return <><div className="sp-heading"><div><span className="sp-eyebrow">Seller module</span><h1>{page}</h1><p>{labels[page] || 'This module is not connected to the existing database.'}</p></div></div><section className="sp-card sp-module"><h2>{page}</h2><p>{labels[page] || 'No database-backed data is available for this module.'}</p></section></>;
  }

  const pageView = page === 'Dashboard' ? dashboard()
    : page === 'Products' ? productsPage()
      : page === 'Add Product' ? addProductPage()
        : page === 'Inventory' ? inventoryPage()
          : page === 'Orders' ? ordersPage()
            : page === 'Delivery' ? deliveryModulePage()
            : page === 'Customers' ? customersPage()
            : page === 'Payouts' ? payoutsPage()
              : page === 'Business Profile' ? profilePage()
                : page === 'Analytics' || page === 'Sales & Earnings' ? analyticsPage()
                  : otherPage();

  if (loading) return <div className="seller-app"><main className="sp-content">
    {page === 'Dashboard' ? <div className="sp-dashboard-skeleton" role="status" aria-label="Loading seller dashboard">
      <span className="sr-only">Loading seller dashboard data</span>
      <div className="sp-dashboard-skeleton-heading" />
      <div className="sp-dashboard-skeleton-kpis">{Array.from({ length: 12 }, (_, index) => <span key={index} />)}</div>
      <div className="sp-dashboard-skeleton-panel" />
      <div className="sp-dashboard-skeleton-panel" />
    </div> : <div role="status">Loading seller account…</div>}
  </main></div>;
  if (loadError) return <div className="seller-app"><main className="sp-content"><div className="sp-card"><h1>Seller data unavailable</h1><p>{loadError}</p><button className="sp-button secondary" onClick={refreshData}>Try again</button></div></main></div>;

  return <div className="seller-app">
    <aside className={`sp-sidebar ${drawer ? 'open' : ''}`}>
      <div className="sp-brand"><div className="sp-brand-mark">S</div><div><strong>{profile?.businessName || 'SELLER'}</strong><small>SELLER PANEL</small></div><button className="sp-close" onClick={() => setDrawer(false)}><X size={18} /></button></div>
      <nav>{groups.map((group) => <div className="sp-nav-group" key={group.label}><small>{group.label}</small>{group.items.map(([label, Icon]) => <button key={label} className={page === label || (page === 'Add Product' && label === 'Products') ? 'active' : ''} onClick={() => go(label)}><Icon size={16} /><span>{label}</span></button>)}</div>)}</nav>
      <div className="sp-sidebar-bottom"><div className="sp-support"><Headphones size={16} /><span><strong>Seller workspace</strong><small>Database connected</small></span></div><button className="sp-profile" onClick={() => go('Business Profile')}><span className="sp-avatar">{(profile?.userName || 'S').slice(0, 1).toUpperCase()}</span><span><strong>{profile?.userName || 'Seller'}</strong><small>{profile?.sellerStatus || 'Approved'}</small></span><ChevronDown size={14} /></button><button className="sp-logout" onClick={logout}><LogOut size={15} /> Sign out</button></div>
    </aside>
    <div className={`sp-overlay ${drawer ? 'visible' : ''}`} onClick={() => setDrawer(false)} />
    <section className="sp-main">
      <header className="sp-header"><button className="sp-menu" onClick={() => setDrawer(true)}><Menu size={20} /></button><div className="sp-header-title"><strong>{page}</strong><small>Seller / {page}</small></div><div className="sp-header-actions"><label className="sp-header-search"><Search size={16} /><input placeholder={page === 'Customers' ? 'Search customers...' : page === 'Delivery' ? 'Search order ID...' : page === 'Orders' ? 'Search orders...' : 'Search products...'} value={query} onChange={(event) => { setQuery(event.target.value); if (page === 'Customers') setCustomerPage(1); if (page === 'Delivery') setDeliveryPage(1); }} /></label><button className="sp-icon-button" title="Refresh seller data" onClick={refreshData}><Activity size={18} /></button><button className="sp-icon-button" title="Help"><CircleHelp size={18} /></button><span className="sp-avatar">{(profile?.userName || 'S').slice(0, 1).toUpperCase()}</span></div></header>
      <main className="sp-content">{pageView}</main>
    </section>
    {toast && <div className="sp-toast"><Check size={16} />{toast}</div>}
  </div>;
}
