import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, Bell, Box, Building2, Check, ChevronDown, CircleHelp, ClipboardList,
  CreditCard, DollarSign, Download, FileText, Headphones, LayoutDashboard, ListTree, Menu, Package, PanelLeftClose,
  Pencil, Plus, RefreshCw, Search, Settings, ShieldCheck, ShoppingCart, Tag, Truck, UserRound, Users, Wallet, X, XCircle,
  Eye,
} from 'lucide-react';
import AdminCatalogManager from './AdminCatalogPage';
import CustomerManagementPage from './CustomerManagementPage';
import CouponManagementPage from './CouponManagementPage';
import NotificationManagementPage from './NotificationManagementPage';
import SupportManagementPage from './SupportManagementPage';

const navGroups = [
  { label: 'Workspace', items: [['Dashboard', LayoutDashboard], ['Analytics', BarChart3], ['Orders', ShoppingCart]] },
  { label: 'Marketplace', items: [['Products', Package], ['Brands', Tag], ['Subcategories', ListTree], ['Sellers', Users], ['Customers', UserRound], ['Projects', Building2]] },
  { label: 'Operations', items: [['Inventory', Box], ['Warehouses', Building2], ['Delivery & Fleet', Truck], ['Finance', Wallet], ['Credit Management', CreditCard]] },
  { label: 'Growth', items: [['Coupons & Offers', Activity], ['Reviews', FileText], ['Support', Headphones], ['Notifications', Bell], ['AI Management', Activity], ['CMS / Website', LayoutDashboard], ['Reports', Download]] },
  { label: 'Control', items: [['Admin & Security', ShieldCheck], ['Settings', Settings]] },
];

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

function StatusBadge({ value }) {
  const tone = String(value || '').toLowerCase().replaceAll(' ', '-');
  return <span className={`sa-status sa-status-${tone}`}>{value}</span>;
}

function StatCard({ label, value, change, icon: Icon, tone = 'lime' }) {
  return (
    <div className="sa-stat-card">
      <div className={`sa-stat-icon ${tone}`}><Icon size={18} /></div>
      <div className="sa-stat-copy">
        <span>{label}</span><strong>{value}</strong><small className={change?.startsWith('-') ? 'negative' : ''}>{change} <em>vs previous period</em></small>
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return <div className="sa-empty" role="status">{children}</div>;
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
  if (body.trim()) {
    try { data = JSON.parse(body); } catch { data = null; }
  }
  if (!response.ok) {
    const error = new Error(data?.error || `The admin service returned HTTP ${response.status}.`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export default function SuperAdminPage({ products = [], onUpdateProductApproval }) {
  const [activePage, setActivePage] = useState('Dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);

  const [adminProducts, setAdminProducts] = useState([]);
  const [adminProductsTotal, setAdminProductsTotal] = useState(0);
  const [adminProductsLoading, setAdminProductsLoading] = useState(true);
  const [adminProductsError, setAdminProductsError] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('');
  const [adminQuery, setAdminQuery] = useState('');
  const [adminSort, setAdminSort] = useState('createdAt');
  const [adminDir, setAdminDir] = useState('desc');
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(20);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [dashboardSummaryLoading, setDashboardSummaryLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [approvalDialog, setApprovalDialog] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (adminStatusFilter) params.set('status', adminStatusFilter);
        if (adminQuery) params.set('q', adminQuery);
        params.set('sort', adminSort);
        params.set('dir', adminDir);
        params.set('page', String(adminPage));
        params.set('pageSize', String(adminPageSize));
        const data = await api(`/api/admin/products?${params.toString()}`);
        if (active) {
          setAdminProducts(Array.isArray(data?.products) ? data.products : []);
          setAdminProductsTotal(Number(data?.total) || 0);
          setAdminProductsError('');
        }
      } catch (error) {
        if (!active) return;
        setAdminProductsError(error.message);
        setAdminProducts([]);
      } finally {
        if (active) setAdminProductsLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [adminStatusFilter, adminQuery, adminSort, adminDir, adminPage, adminPageSize]);

  useEffect(() => {
    let active = true;
    async function load() {
      setDashboardSummaryLoading(true);
      try {
        const data = await api('/api/admin/dashboard/summary');
        if (active) {
          setDashboardSummary(data);
        }
      } catch {
        if (!active) return;
      } finally {
        if (active) setDashboardSummaryLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { pending: 0, approved: 0, rejected: 0, inactive: 0 };
    for (const product of adminProducts) {
      const key = String(product.status || '').toLowerCase();
      if (counts[key] !== undefined) counts[key] += 1;
    }
    return counts;
  }, [adminProducts]);

  const filteredProducts = useMemo(() => {
    const normalized = adminQuery.trim().toLowerCase();
    return adminProducts.filter((item) => {
      const match = !normalized
        || `${item.name || ''} ${item.sku || ''} ${item.category || ''} ${item.sellerBusinessName || ''} ${item.brandName || item.brandId || ''}`.toLowerCase().includes(normalized);
      const statusMatch = !adminStatusFilter || String(item.status || '').toLowerCase() === adminStatusFilter;
      return match && statusMatch;
    });
  }, [adminProducts, adminQuery, adminStatusFilter]);

  const sortedProducts = useMemo(() => {
    const dir = adminDir === 'asc' ? 1 : -1;
    return [...filteredProducts].sort((a, b) => {
      const av = a[adminSort] == null ? '' : a[adminSort];
      const bv = b[adminSort] == null ? '' : b[adminSort];
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }, [filteredProducts, adminSort, adminDir]);

  const productPageCount = Math.max(1, Math.ceil(adminProductsTotal / adminPageSize));
  const visibleProducts = sortedProducts.slice((adminPage - 1) * adminPageSize, adminPage * adminPageSize);

  function notify(message) { setToast(message); window.setTimeout(() => setToast(''), 2400); }
  function choosePage(page) { setActivePage(page); setMobileOpen(false); setQuery(''); }

  async function requestApproval(productId, status, notes = '') {
    setApprovalDialog(null);
    setRejectionReason('');
    try {
      await api(`/api/admin/products/${productId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      });
      notify(`Product marked ${status}.`);
    } catch (error) {
      notify(error.message);
    }
  }

  function confirmAction(productId, status) {
    if (status === 'rejected') {
      setApprovalDialog({ productId, status });
      setRejectionReason('');
      return;
    }
    if (window.confirm(`Are you sure you want to ${status} this product?`)) {
      requestApproval(productId, status);
    }
  }

  function renderDashboard() {
    return (
      <>
        <div className="sa-page-heading">
          <div><span className="sa-eyebrow">Platform overview</span><h1>Admin overview</h1><p>Real marketplace data from the connected database.</p></div>
        </div>
        <div className="sa-stats-grid">
          <StatCard label="Total products" value={adminProductsTotal.toLocaleString('en-IN')} change={adminProductsLoading ? 'Loading…' : ''} icon={Package} tone="blue" />
          <StatCard label="Pending approval" value={statusCounts.pending.toLocaleString('en-IN')} change={adminProductsLoading ? 'Loading…' : ''} icon={AlertTriangle} tone="orange" />
          <StatCard label="Approved" value={statusCounts.approved.toLocaleString('en-IN')} change={adminProductsLoading ? 'Loading…' : ''} icon={Check} tone="lime" />
          <StatCard label="Rejected" value={statusCounts.rejected.toLocaleString('en-IN')} change={adminProductsLoading ? 'Loading…' : ''} icon={XCircle} tone="rose" />
        </div>
        {dashboardSummary && (
          <div className="sa-stats-grid" style={{ marginTop: 14 }}>
            <StatCard label="Total customers" value={dashboardSummary.totalCustomers.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={UserRound} tone="blue" />
            <StatCard label="Active customers" value={dashboardSummary.activeCustomers.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={Check} tone="lime" />
            <StatCard label="Blocked customers" value={dashboardSummary.blockedCustomers.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={XCircle} tone="rose" />
            <StatCard label="Open support tickets" value={dashboardSummary.openSupportTickets.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={Headphones} tone="orange" />
            <StatCard label="Resolved tickets" value={dashboardSummary.resolvedTickets.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={CheckCircle2} tone="lime" />
            <StatCard label="Total notifications" value={dashboardSummary.totalNotifications.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={Bell} tone="blue" />
            <StatCard label="Active coupons" value={dashboardSummary.activeCoupons.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={Tag} tone="green" />
            <StatCard label="Coupon usage" value={dashboardSummary.couponUsage.toLocaleString('en-IN')} change={dashboardSummaryLoading ? 'Loading…' : ''} icon={CreditCard} tone="orange" />
          </div>
        )}
        {adminProductsError && <div className="sa-alert error" role="alert">{adminProductsError}</div>}
      </>
    );
  }

  function renderProductDetails(product) {
    return (
      <div className="sa-detail-card">
        <h3>{product.name}</h3>
        <div className="sa-detail-grid">
          <div><strong>SKU</strong><span>{product.sku || '—'}</span></div>
          <div><strong>Seller</strong><span>{product.sellerBusinessName || '—'}</span></div>
          <div><strong>Category</strong><span>{product.category || '—'}</span></div>
          <div><strong>Brand</strong><span>{product.brandName || product.brandId || '—'}</span></div>
          <div><strong>Selling price</strong><span>{money(product.price)}</span></div>
          <div><strong>MRP</strong><span>{product.mrp != null ? money(product.mrp) : '—'}</span></div>
          <div><strong>Discount</strong><span>{product.discountPercent ? `${product.discountPercent}%` : '0%'}</span></div>
          <div><strong>Stock</strong><span>{product.stock != null ? product.stock : '—'} {product.unit || ''}</span></div>
          <div><strong>Status</strong><span><StatusBadge value={product.status} /></span></div>
          <div><strong>Submitted</strong><span>{product.createdAt ? new Date(product.createdAt).toLocaleString() : '—'}</span></div>
        </div>
        {product.description && <div><strong>Description</strong><p>{product.description}</p></div>}
      </div>
    );
  }

  function productRowActions(item) {
    if (item.status === 'pending') {
      return (
        <>
          <button title="Approve" onClick={() => confirmAction(item.id, 'approved')}>Approve</button>
          <button title="Reject" onClick={() => confirmAction(item.id, 'rejected')}>Reject</button>
        </>
      );
    }
    if (item.status === 'approved') {
      return <button title="Deactivate" onClick={() => confirmAction(item.id, 'inactive')}>Deactivate</button>;
    }
    return <button title="Resubmit" onClick={() => confirmAction(item.id, 'pending')}>Resubmit</button>;
  }

  function renderProducts() {
    const tableHeader = (
      <thead>
        <tr>
          <th>Product</th><th>SKU</th><th>Seller</th><th>Category</th><th>Brand</th><th>Price</th><th>MRP</th><th>Stock</th><th>Submitted</th><th>Status</th><th>Actions</th>
        </tr>
      </thead>
    );
    const productRows = visibleProducts.map((item) => (
      <tr key={item.id}>
        <td><div className="sa-product-name"><strong>{item.name}</strong></div></td>
        <td>{item.sku || '—'}</td>
        <td>{item.sellerBusinessName || '—'}</td>
        <td>{item.category || '—'}</td>
        <td>{item.brandName || item.brandId || '—'}</td>
        <td>{money(item.price)}</td>
        <td>{item.mrp != null ? money(item.mrp) : '—'}</td>
        <td>{item.stock != null ? item.stock : '—'} {item.unit || ''}</td>
        <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</td>
        <td><StatusBadge value={item.status} /></td>
        <td><div className="sa-row-actions"><button title="View details" onClick={() => setSelectedProduct(item)}><Eye size={14} /></button>{productRowActions(item)}</div></td>
      </tr>
    ));
    const pagination = adminProductsTotal > 0 ? (
      <div className="sa-pagination">
        <span>Page {Math.min(adminPage, productPageCount)} of {productPageCount}</span>
        <div>
          <button className="sa-button secondary" disabled={adminPage <= 1} onClick={() => setAdminPage((p) => Math.max(1, p - 1))}>Previous</button>
          <button className="sa-button secondary" disabled={adminPage >= productPageCount} onClick={() => setAdminPage((p) => Math.min(productPageCount, p + 1))}>Next</button>
        </div>
      </div>
    ) : null;

    return (
      <>
        <div className="sa-page-heading">
          <div><span className="sa-eyebrow">Marketplace catalog</span><h1>Products</h1><p>Review and approve seller listings from the live database.</p></div>
          <button className="sa-button primary" onClick={() => { setSelectedProduct(null); }}><RefreshCw size={14} /> Refresh</button>
        </div>
        {adminProductsError && (
          <div className="sa-alert error" role="alert">
            {adminProductsError}
            <button className="sa-button secondary" onClick={() => { setAdminPage(1); }}>Try again</button>
          </div>
        )}
        <div className="sa-toolbar">
          <label className="sa-search"><Search size={16} /><input value={adminQuery} onChange={(event) => { setAdminQuery(event.target.value); setAdminPage(1); }} placeholder="Search products, SKU or seller..." /></label>
          <select value={adminStatusFilter} onChange={(event) => { setAdminStatusFilter(event.target.value); setAdminPage(1); }}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="inactive">Inactive</option>
          </select>
          <select value={adminSort} onChange={(event) => { setAdminSort(event.target.value); setAdminPage(1); }}>
            <option value="createdAt">Submitted (newest)</option>
            <option value="name">Name</option>
            <option value="sku">SKU</option>
            <option value="price">Price</option>
            <option value="stock">Stock</option>
            <option value="status">Status</option>
          </select>
          <select value={String(adminDir)} onChange={(event) => { setAdminDir(event.target.value === 'asc' ? 'asc' : 'desc'); setAdminPage(1); }}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
        {adminProductsLoading ? (
          <section className="sa-card sa-table-wrap"><div className="sa-empty" role="status">Loading products…</div></section>
        ) : adminProductsTotal === 0 ? (
          <section className="sa-card sa-table-wrap"><div className="sa-empty" role="status">No products found in the database.</div></section>
        ) : (
          <section className="sa-card sa-table-wrap">
            <div className="sa-table-title"><h2>All products <span>{adminProductsTotal}</span></h2></div>
            <div className="sa-scroll">
              <table>{tableHeader}<tbody>{productRows}</tbody></table>
            </div>
            {pagination}
          </section>
        )}
        {selectedProduct && (
          <div className="sa-drawer-backdrop" onMouseDown={() => setSelectedProduct(null)}>
            <aside className="sa-drawer" onMouseDown={(event) => event.stopPropagation()}>
              <div className="sa-modal-head">
                <div><span className="sa-eyebrow">Product details</span><h2>{selectedProduct.name}</h2></div>
                <button onClick={() => setSelectedProduct(null)}><X size={18} /></button>
              </div>
              {renderProductDetails(selectedProduct)}
              <div className="sa-modal-actions">
                {selectedProduct.status === 'pending' ? (
                  <>
                    <button className="sa-button secondary" onClick={() => { setSelectedProduct(null); confirmAction(selectedProduct.id, 'approved'); }}>Approve</button>
                    <button className="sa-button secondary" onClick={() => { setSelectedProduct(null); confirmAction(selectedProduct.id, 'rejected'); }}>Reject</button>
                  </>
                ) : selectedProduct.status === 'approved' ? (
                  <button className="sa-button secondary" onClick={() => { setSelectedProduct(null); confirmAction(selectedProduct.id, 'inactive'); }}>Deactivate</button>
                ) : (
                  <button className="sa-button secondary" onClick={() => { setSelectedProduct(null); confirmAction(selectedProduct.id, 'pending'); }}>Resubmit</button>
                )}
                <button className="sa-button primary" onClick={() => setSelectedProduct(null)}>Close</button>
              </div>
            </aside>
          </div>
        )}
        {approvalDialog && (
          <div className="sa-drawer-backdrop" onMouseDown={() => setApprovalDialog(null)}>
            <aside className="sa-drawer" onMouseDown={(event) => event.stopPropagation()}>
              <div className="sa-modal-head">
                <div><span className="sa-eyebrow">{approvalDialog.status === 'rejected' ? 'Reject product' : `Mark ${approvalDialog.status}`}</span><h2>Confirm action</h2></div>
                <button onClick={() => setApprovalDialog(null)}><X size={18} /></button>
              </div>
              <div className="sa-detail-card">
                <p>Are you sure you want to mark this product <strong>{approvalDialog.status}</strong>? This change is recorded in the product approval history.</p>
                {approvalDialog.status === 'rejected' && (
                  <div><label>Rejection reason<textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows="3" placeholder="Reason for rejection…" /></label></div>
                )}
              </div>
              <div className="sa-modal-actions">
                <button className="sa-button secondary" onClick={() => setApprovalDialog(null)}>Cancel</button>
                <button className="sa-button primary" onClick={() => requestApproval(approvalDialog.productId, approvalDialog.status, rejectionReason)}>
                  {approvalDialog.status === 'rejected' ? 'Reject' : `Mark ${approvalDialog.status}`}
                </button>
              </div>
            </aside>
          </div>
        )}
      </>
    );
  }

  function renderOrders() {
    return (
      <>
        <div className="sa-page-heading"><div><span className="sa-eyebrow">Marketplace operations</span><h1>Orders</h1><p>Order management is handled per seller in the seller panel.</p></div></div>
        <EmptyState>No order records to display here.</EmptyState>
      </>
    );
  }

  function renderSellers() {
    return (
      <>
        <div className="sa-page-heading"><div><span className="sa-eyebrow">Partner network</span><h1>Sellers</h1><p>Seller records are administered through the seller authentication system.</p></div></div>
        <EmptyState>No seller records to display here.</EmptyState>
      </>
    );
  }

  function renderGenericPage() {
    const details = { Analytics: ['Analytics', 'Track marketplace growth, category demand and seller performance.', BarChart3], Customers: ['Customers', 'Understand contractors, builders and retail buyers across the platform.', Users], Inventory: ['Inventory', 'Monitor stock value, warehouse availability and low-stock risk.', Box], Warehouses: ['Warehouses', 'Coordinate stock, dispatch rates and warehouse capacity.', Building2], 'Delivery & Fleet': ['Delivery & Fleet', 'Live logistics operations, drivers and delivery performance.', Truck], Finance: ['Finance', 'Revenue, commissions, refunds, GST and seller payouts.', Wallet], 'Credit Management': ['Credit Management', 'Review B2B limits, utilization and overdue accounts.', CreditCard], 'Coupons & Offers': ['Coupons & Offers', 'Create offers, flash deals and referral campaigns.', Activity], Reviews: ['Reviews', 'Moderate customer feedback and protect marketplace quality.', FileText], Support: ['Support', 'Resolve customer and seller tickets and protect marketplace quality.', Headphones], Notifications: ['Notifications', 'Compose and track platform notifications across the platform.', Bell], 'AI Management': ['AI Management', 'Review generated images, descriptions and usage.', Activity], 'CMS / Website': ['CMS / Website', 'Control homepage sections, banners and featured products.', LayoutDashboard], Reports: ['Reports', 'Generate sales, seller, finance, GST and delivery reports.', Download], 'Admin & Security': ['Admin & Security', 'Manage admin users, roles, permissions and audit logs.', ShieldCheck], Settings: ['Settings', 'Configure business, delivery, payments, GST and notifications.', Settings], Projects: ['Projects', 'Keep contractor projects and material requirements organized.', Building2] }[activePage] || ['Dashboard', 'Platform overview', LayoutDashboard];
    const Icon = details[2];
    return (
      <>
        <div className="sa-page-heading"><div><span className="sa-eyebrow">Admin module</span><h1>{details[0]}</h1><p>{details[1]}</p></div></div>
        <EmptyState>This module is not backed by demo data.</EmptyState>
      </>
    );
  }

  return (
    <div className="super-admin-shell">
      <aside className={`sa-sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sa-brand">
          <div className="sa-brand-mark">C</div>
          <div><strong>CONSTRUCTOR</strong><small>SUPER ADMIN</small></div>
          <button className="sa-close-sidebar" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <nav>
          {navGroups.map((group) => (
            <div className="sa-nav-group" key={group.label}>
              <small>{group.label}</small>
              {group.items.map(([label, Icon]) => {
                let badge = '';
                if (label === 'Products') badge = adminProductsTotal.toLocaleString('en-IN');
                if (label === 'Orders') badge = '—';
                if (label === 'Sellers') badge = '—';
                return (
                  <button key={label} className={activePage === label ? 'active' : ''} onClick={() => choosePage(label)}>
                    <Icon size={16} /><span>{label}</span><b>{badge}</b>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sa-sidebar-bottom">
          <div className="sa-support-box"><Headphones size={17} /><span><strong>Need help?</strong><small>Contact operations</small></span></div>
          <button className="sa-user"><span className="sa-user-avatar">AS</span><span><strong>Arjun Singh</strong><small>Super Admin</small></span><ChevronDown size={14} /></button>
        </div>
      </aside>
      <div className={`sa-overlay ${mobileOpen ? 'visible' : ''}`} onClick={() => setMobileOpen(false)} />
      <section className="sa-main">
        <header className="sa-header">
          <button className="sa-mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="sa-header-title"><strong>{activePage}</strong><span>Admin / {activePage}</span></div>
          <div className="sa-header-actions">
            <label className="sa-header-search"><Search size={16} /><input placeholder="Search anything..." onChange={(event) => setQuery(event.target.value)} /></label>
            <button className="sa-icon-button" onClick={() => notify('You are all caught up')}><Bell size={18} /><i /></button>
            <button className="sa-icon-button" onClick={() => notify('Help centre opened')}><CircleHelp size={18} /></button>
            <div className="sa-header-profile"><span className="sa-user-avatar">AS</span><span><strong>Arjun Singh</strong><small>Super Admin</small></span><ChevronDown size={14} /></div>
          </div>
        </header>
        <main className="sa-content">
          {activePage === 'Brands' ? <AdminCatalogManager mode="brands" /> : activePage === 'Subcategories' ? <AdminCatalogManager mode="subcategories" /> : activePage === 'Dashboard' ? renderDashboard() : activePage === 'Products' ? renderProducts() : activePage === 'Orders' ? renderOrders() : activePage === 'Sellers' ? renderSellers() : activePage === 'Customers' ? <CustomerManagementPage /> : activePage === 'Coupons & Offers' ? <CouponManagementPage /> : activePage === 'Notifications' ? <NotificationManagementPage /> : activePage === 'Support' ? <SupportManagementPage /> : renderGenericPage()}
        </main>
        </section>
        {toast && <div className="sa-toast"><Check size={16} />{toast}</div>}
      </div>
    );
  }
