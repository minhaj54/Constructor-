import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, ChevronDown, Clock, Eye, Filter, Phone, Search, User, X } from 'lucide-react';

const I18N = {
  en: {
    customers: 'Customers',
    subtitle: 'Manage customer accounts, contact details and order history.',
    search: 'Search customers by name or email…',
    status: 'All customers',
    from: 'From',
    to: 'To',
    refresh: 'Refresh',
    totalCustomers: 'Total customers',
    activeCustomers: 'Active customers',
    blockedCustomers: 'Blocked customers',
    noCustomers: 'No customers found.',
    loading: 'Loading customers…',
    error: 'Unable to load customers.',
    profile: 'Customer profile',
    contactInfo: 'Contact information',
    orderHistory: 'Order history',
    noOrders: 'No orders on record.',
    totalOrders: 'Total orders',
    totalSpent: 'Total spent',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    close: 'Close',
    email: 'Email',
    name: 'Name',
    registered: 'Registered',
    statusActive: 'Active',
    statusBlocked: 'Blocked',
    accountStatus: 'Account status',
  },
  hi: {
    customers: 'ग्राहक',
    subtitle: 'ग्राहक खाते, संपर्क विवरण और ऑर्डर इतिहास प्रबंधित करें।',
    search: 'नाम या ईमेल से ग्राहक खोजें…',
    status: 'सभी ग्राहक',
    from: 'से',
    to: 'तक',
    refresh: 'ताज़ा करें',
    totalCustomers: 'कुल ग्राहक',
    activeCustomers: 'सक्रिय ग्राहक',
    blockedCustomers: 'ब्लॉक किए गए ग्राहक',
    noCustomers: 'कोई ग्राहक नहीं मिला।',
    loading: 'ग्राहक लोड हो रहे हैं…',
    error: 'ग्राहक लोड करने में असमर्थ।',
    profile: 'ग्राहक प्रोफ़ाइल',
    contactInfo: 'संपर्क जानकारी',
    orderHistory: 'ऑर्डर इतिहास',
    noOrders: 'कोई ऑर्डर दर्ज नहीं है।',
    totalOrders: 'कुल ऑर्डर',
    totalSpent: 'कुल खर्च',
    delivered: 'डिलीवर किया गया',
    cancelled: 'रद्द किया गया',
    close: 'बंद करें',
    email: 'ईमेल',
    name: 'नाम',
    registered: 'पंजीकरण',
    statusActive: 'सक्रिय',
    statusBlocked: 'ब्लॉक किया गया',
    accountStatus: 'खाता स्थिति',
  },
};

function api(path, options = {}) {
  const response = fetch(path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  return response.then(async (res) => {
    const body = await res.text();
    let data = null;
    if (body.trim()) {
      try { data = JSON.parse(body); } catch { data = null; }
    }
    if (!res.ok) {
      const error = new Error(data?.error || `The admin service returned HTTP ${res.status}.`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  });
}

function money(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function statusTone(value) {
  const key = String(value || '').toLowerCase().replaceAll(' ', '-');
  return `sa-status sa-status-${key}`;
}

export default function CustomerManagementPage({ language = 'en' }) {
  const t = I18N[language] || I18N.en;
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [query, setQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('pageSize', String(pageSize));
        if (query) params.set('q', query);
        if (fromDate) params.set('from', fromDate);
        if (toDate) params.set('to', toDate);
        const data = await api(`/api/admin/customers?${params.toString()}`);
        if (active) {
          setCustomers(Array.isArray(data?.customers) ? data.customers : []);
          setTotal(Number(data?.total) || 0);
          setError('');
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || t.error);
        setCustomers([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [page, pageSize, query, fromDate, toDate, language, t.error]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const visibleCustomers = customers.slice((page - 1) * pageSize, page * pageSize);

  function openCustomer(customer) {
    setSelectedCustomer(customer);
  }

  return (
    <section className="sa-card">
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">{t.customers}</span>
          <h1>Customer management</h1>
          <p>{t.subtitle}</p>
        </div>
        <button className="sa-button primary" onClick={() => { setPage(1); setQuery(''); setFromDate(''); setToDate(''); }}><Search size={14} /> {t.refresh}</button>
      </div>

      {error && <div className="sa-alert error" role="alert">{error}</div>}

      <div className="sa-toolbar">
        <label className="sa-search"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={t.search} /></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#647168', fontWeight: 800 }}>{t.from}<input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} /></label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#647168', fontWeight: 800 }}>{t.to}<input type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} /></label>
      </div>

      <div className="sa-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.totalCustomers}</span>
          <strong style={{ fontSize: 26 }}>{total.toLocaleString('en-IN')}</strong>
        </div>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.activeCustomers}</span>
          <strong style={{ fontSize: 26 }}>{total.toLocaleString('en-IN')}</strong>
          <small style={{ color: '#568021' }}>{t.statusActive}</small>
        </div>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.blockedCustomers}</span>
          <strong style={{ fontSize: 26 }}>0</strong>
          <small style={{ color: '#a33b2c' }}>{t.statusBlocked}</small>
        </div>
      </div>

      {loading ? (
        <div className="sa-empty" role="status">{t.loading}</div>
      ) : total === 0 ? (
        <div className="sa-empty" role="status">{t.noCustomers}</div>
      ) : (
        <section className="sa-table-wrap">
          <div className="sa-table-title"><h2>All customers <span>{total}</span></h2></div>
          <div className="sa-scroll">
            <table>
              <thead>
                <tr>
                  <th>Customer</th><th>Email</th><th>Registered</th><th>Status</th><th>Orders</th><th>Spent</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="sa-product-name"><span className="customer-avatar">{customer.name ? customer.name[0] : '?'}</span><strong>{customer.name}</strong></div>
                    </td>
                    <td>{customer.email}</td>
                    <td><small>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN') : '—'}</small></td>
                    <td><span className={statusTone(customer.status)}>{customer.status}</span></td>
                    <td>{customer.orderCount ?? '—'}</td>
                    <td>{customer.totalSpent ?? '—'}</td>
                    <td>
                      <button className="sa-button secondary" title="View profile" onClick={() => openCustomer(customer)}><Eye size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sp-product-pagination" style={{ marginTop: 0, borderTop: '1px solid #edf1ec', padding: '10px 19px' }}>
            <span>Page {Math.min(page, pageCount)} of {pageCount}</span>
            <div style={{ display: 'flex', gap: 7 }}>
              <button className="sa-button secondary" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</button>
              <button className="sa-button secondary" disabled={page >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>Next</button>
            </div>
          </div>
        </section>
      )}

      {selectedCustomer && (
        <div className="sa-drawer-backdrop" onMouseDown={() => setSelectedCustomer(null)}>
          <aside className="sa-drawer" onMouseDown={(event) => event.stopPropagation()}>
            <div className="sa-modal-head">
              <div><span className="sa-eyebrow">{t.profile}</span><h2>{selectedCustomer.name}</h2></div>
              <button onClick={() => setSelectedCustomer(null)}><X size={18} /></button>
            </div>
            <div className="sa-detail-card">
              <div className="sa-detail-grid">
                <div><strong>{t.email}</strong><span>{selectedCustomer.email}</span></div>
                <div><strong>{t.name}</strong><span>{selectedCustomer.name}</span></div>
                <div><strong>{t.registered}</strong><span>{selectedCustomer.createdAt ? new Date(selectedCustomer.createdAt).toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN') : '—'}</span></div>
                <div><strong>{t.accountStatus}</strong><span className={statusTone(selectedCustomer.status)}>{selectedCustomer.status}</span></div>
                <div><strong>{t.contactInfo}</strong><span>{selectedCustomer.addresses?.length ? selectedCustomer.addresses.map((a) => a.city).join(', ') : '—'}</span></div>
              </div>
            </div>
            <div className="sa-detail-card" style={{ marginTop: 14 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>{t.orderHistory}</h3>
              {selectedCustomer.orders && selectedCustomer.orders.length ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #edf1ec' }}>
                      <th style={{ textAlign: 'left', padding: '8px 0', color: '#8b978e', fontSize: 9 }}>{t.name}</th>
                      <th style={{ textAlign: 'right', padding: '8px 0', color: '#8b978e', fontSize: 9 }}>{t.totalSpent}</th>
                      <th style={{ textAlign: 'right', padding: '8px 0', color: '#8b978e', fontSize: 9 }}>{t.status}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedCustomer.orders.map((order) => (
                      <tr key={order.id} style={{ borderBottom: '1px solid #edf1ec' }}>
                        <td style={{ padding: '8px 0' }}><strong>#{order.orderNumber}</strong></td>
                        <td style={{ padding: '8px 0', textAlign: 'right' }}>{money(order.totalAmount)}</td>
                        <td style={{ padding: '8px 0', textAlign: 'right' }}><span className={statusTone(order.orderStatus)}>{order.orderStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="sa-empty" role="status">{t.noOrders}</div>
              )}
              <div className="sa-detail-grid" style={{ marginTop: 12 }}>
                <div><strong>{t.totalOrders}</strong><span>{selectedCustomer.summary?.totalOrders ?? '—'}</span></div>
                <div><strong>{t.totalSpent}</strong><span>{money(selectedCustomer.summary?.totalSpent)}</span></div>
                <div><strong>{t.delivered}</strong><span>{selectedCustomer.summary?.deliveredOrders ?? '—'}</span></div>
                <div><strong>{t.cancelled}</strong><span>{selectedCustomer.summary?.cancelledOrders ?? '—'}</span></div>
              </div>
            </div>
            <div className="sa-modal-actions">
              <button className="sa-button primary" onClick={() => setSelectedCustomer(null)}>{t.close}</button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
