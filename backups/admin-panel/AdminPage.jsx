import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, BadgeCheck, BarChart3, CheckCircle2, ClipboardCheck, Clock3, Download, PackageCheck, ShieldCheck, Truck, XCircle } from 'lucide-react';

const initialReviewQueue = [
  {
    id: 101,
    name: 'Premium TMT Rod 12mm',
    seller: 'Sharma Steel Traders',
    category: 'Steel',
    price: 720,
    stock: 45,
    status: 'Pending Approval',
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 102,
    name: 'Ultratech Cement 50kg',
    seller: 'Metro Cement Supply',
    category: 'Cement',
    price: 410,
    stock: 120,
    status: 'Pending Approval',
    image: 'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 103,
    name: 'Apex Paint 20L',
    seller: 'Color House Depot',
    category: 'Paint',
    price: 5950,
    stock: 18,
    status: 'Needs Changes',
    image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=700&q=80',
  },
];

const initialOrders = [
  { id: 'ADM-21', customer: 'Amit Sharma', orderValue: 15750, status: 'Accepted Orders', date: 'Today' },
  { id: 'ADM-22', customer: 'Vikram Singh', orderValue: 9800, status: 'Preparing', date: 'Today' },
  { id: 'ADM-23', customer: 'Rohit Mehta', orderValue: 23400, status: 'Ready for Dispatch', date: 'Today' },
  { id: 'ADM-24', customer: 'Deepak P.', orderValue: 8600, status: 'Out for Delivery', date: 'Today' },
];

export default function AdminPage({ products, onUpdateProductApproval }) {
  const [reviewQueue, setReviewQueue] = useState(initialReviewQueue);
  const [orders, setOrders] = useState(initialOrders);
  const [selectedTab, setSelectedTab] = useState('overview');

  const metrics = useMemo(() => {
    const pending = products.filter((product) => product.approved === false || product.status === 'Pending Approval').length;
    const approved = products.filter((product) => product.approved === true && product.active !== false).length;
    const outOfStock = products.filter((product) => Number(product.stockQty || 0) <= 0).length;
    const revenue = products.reduce((sum, product) => sum + Number(product.sellingPrice || 0), 0);

    return {
      totalProducts: products.length,
      pendingApprovals: pending,
      approvedProducts: approved,
      outOfStock,
      todayRevenue: 186420,
      totalRevenue: revenue,
      sellers: 24,
      lowStock: products.filter((product) => Number(product.stockQty || 0) <= Number(product.lowStockThreshold || 10)).length,
    };
  }, [products]);

  function setProductStatus(productId, decision) {
    const payload = {
      approved: decision === 'approve',
      active: decision === 'approve',
      status: decision === 'approve' ? 'Approved' : decision === 'reject' ? 'Rejected' : 'Changes Requested',
      reviewNote: decision === 'request' ? 'Please update product details and resubmit.' : '',
    };

    onUpdateProductApproval(productId, payload);
    setReviewQueue((current) => current.filter((item) => item.id !== productId));
  }

  function updateOrderStatus(orderId, nextStatus) {
    setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status: nextStatus } : order));
  }

  const pendingProductList = products.filter((product) => product.approved === false || product.status === 'Pending Approval' || product.status === 'Changes Requested');

  const content = {
    overview: <div className="admin-content-grid"><div className="admin-metrics-grid">{[
      { label: 'Total Products', value: metrics.totalProducts, icon: <PackageCheck size={16} /> },
      { label: 'Approved', value: metrics.approvedProducts, icon: <ShieldCheck size={16} /> },
      { label: 'Pending Approval', value: metrics.pendingApprovals, icon: <Clock3 size={16} /> },
      { label: 'Out of Stock', value: metrics.outOfStock, icon: <AlertTriangle size={16} /> },
      { label: 'Sellers', value: metrics.sellers, icon: <BadgeCheck size={16} /> },
      { label: 'Today\'s Revenue', value: `₹${metrics.todayRevenue.toLocaleString('en-IN')}`, icon: <BarChart3 size={16} /> },
      { label: 'Low Stock', value: metrics.lowStock, icon: <BellIcon /> },
      { label: 'Marketplace Value', value: `₹${metrics.totalRevenue.toLocaleString('en-IN')}`, icon: <Download size={16} /> },
    ].map((item) => <div className="admin-metric" key={item.label}><span className="metric-icon">{item.icon}</span><div><small>{item.label}</small><strong>{item.value}</strong></div></div>)}</div><div className="admin-panel-row"><section className="admin-panel"><h3>Approval queue</h3>{pendingProductList.length ? pendingProductList.map((product) => <div className="admin-review-card" key={product.id}><div className="admin-thumb" style={{ backgroundImage: `url(${product.image})` }} /><div className="admin-review-copy"><strong>{product.name || product.title}</strong><small>{product.brand || 'Seller listing'} · {product.category || 'General'}</small><span>{product.status || 'Pending Approval'}</span></div><div className="admin-review-actions"><button className="accept" onClick={() => onUpdateProductApproval(product.id, { approved: true, active: true, status: 'Approved' })}>Approve</button><button className="reject" onClick={() => onUpdateProductApproval(product.id, { approved: false, active: false, status: 'Rejected' })}>Reject</button><button className="request" onClick={() => onUpdateProductApproval(product.id, { approved: false, active: false, status: 'Changes Requested' })}>Request changes</button></div></div>) : <p className="empty-note">No products awaiting review.</p>}</section><section className="admin-panel"><h3>Seller orders</h3>{orders.map((order) => <div className="admin-order-row" key={order.id}><div><strong>{order.id}</strong><small>{order.customer}</small></div><div className="order-status-wrap"><select value={order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value)}><option>Accepted Orders</option><option>Preparing</option><option>Ready for Dispatch</option><option>Out for Delivery</option><option>Delivered</option><option>Cancelled</option></select></div><strong>₹{order.orderValue.toLocaleString('en-IN')}</strong></div>)}</section></div></div>,
    products: <div className="admin-plain-panel"><h3>Marketplace inventory</h3><div className="admin-table"><div className="admin-table-head"><span>Product</span><span>Seller</span><span>Status</span><span>Price</span><span>Stock</span></div>{products.map((product) => <div className="admin-table-row" key={product.id}><span>{product.name || product.title}</span><span>{product.brand || 'Seller listing'}</span><span className={`status-chip ${product.approved ? 'approved' : product.status === 'Rejected' ? 'rejected' : 'pending'}`}>{product.status || (product.approved ? 'Approved' : 'Pending Approval')}</span><span>₹{Number(product.sellingPrice || product.price || 0).toLocaleString('en-IN')}</span><span>{product.stockQty || product.stock || 0}</span></div>)}</div></div>,
    approvals: <div className="admin-plain-panel"><h3>Pending product approvals</h3>{pendingProductList.length ? pendingProductList.map((item) => <div className="approval-card" key={item.id}><div className="approval-image" style={{ backgroundImage: `url(${item.image})` }} /><div><strong>{item.name || item.title}</strong><small>{item.brand || 'Seller listing'} · {item.category || 'General'}</small><p>{item.description || 'Product awaiting marketplace review.'}</p></div><div className="approval-actions"><button className="accept" onClick={() => setProductStatus(item.id, 'approve')}>Approve</button><button className="request" onClick={() => setProductStatus(item.id, 'request')}>Request changes</button><button className="reject" onClick={() => setProductStatus(item.id, 'reject')}>Reject</button></div></div>) : <p className="empty-note">All approvals are caught up.</p>}</div>,
    orders: <div className="admin-plain-panel"><h3>Order management</h3><div className="order-mgmt-grid">{orders.map((order) => <div className="order-box" key={order.id}><div className="order-box-head"><strong>{order.id}</strong><span>{order.date}</span></div><p>{order.customer}</p><small>{order.status}</small><div className="order-box-meta"><span>₹{order.orderValue.toLocaleString('en-IN')}</span><select value={order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value)}>{orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></div></div>)}</div></div>,
    settings: <div className="admin-plain-panel"><h3>Marketplace settings</h3><div className="settings-grid"><label><span>Admin email</span><input defaultValue="admin@constructor.co" /></label><label><span>Marketplace commission</span><input defaultValue="5%" /></label><label><span>Auto-approval</span><select defaultValue="Manual review"><option>Manual review</option><option>Auto-approve trusted sellers</option></select></label><label><span>Verification SLA</span><input defaultValue="24 hours" /></label></div></div>,
  };

  return <main className="page-width inner-page admin-page"><div className="breadcrumb"><a href="/">Home</a><ArrowRight size={13} /><span>Admin</span></div><div className="admin-hero"><div><span className="section-kicker">Marketplace control</span><h1>Seller admin panel<span className="lime-text">.</span></h1></div><button className="primary-button"><ClipboardCheck size={16} /> Export report</button></div><div className="admin-tabs"><button className={selectedTab === 'overview' ? 'selected' : ''} onClick={() => setSelectedTab('overview')}>Overview</button><button className={selectedTab === 'products' ? 'selected' : ''} onClick={() => setSelectedTab('products')}>Inventory</button><button className={selectedTab === 'approvals' ? 'selected' : ''} onClick={() => setSelectedTab('approvals')}>Approvals</button><button className={selectedTab === 'orders' ? 'selected' : ''} onClick={() => setSelectedTab('orders')}>Orders</button><button className={selectedTab === 'settings' ? 'selected' : ''} onClick={() => setSelectedTab('settings')}>Settings</button></div>{content[selectedTab]}</main>;
}

const orderStatuses = ['Accepted Orders', 'Preparing', 'Ready for Dispatch', 'Out for Delivery', 'Delivered', 'Cancelled'];

function BellIcon() {
  return <Truck size={16} />;
}
