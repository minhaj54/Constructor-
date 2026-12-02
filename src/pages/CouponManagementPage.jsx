import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Copy, Plus, RefreshCw, Search, Tag, X, XCircle } from 'lucide-react';

const I18N = {
  en: {
    coupons: 'Coupons & Offers',
    subtitle: 'Create, edit and manage discount coupons. Server-side validation prevents misuse.',
    search: 'Search coupon codes…',
    status: 'All statuses',
    create: 'Create coupon',
    refresh: 'Refresh',
    totalCoupons: 'Total coupons',
    activeCoupons: 'Active coupons',
    couponUsage: 'Coupon usage',
    noCoupons: 'No coupons found.',
    loading: 'Loading coupons…',
    error: 'Unable to load coupons.',
    couponCode: 'Coupon code',
    discountType: 'Discount type',
    percentage: 'Percentage',
    fixed: 'Fixed amount',
    discountValue: 'Discount value',
    minimumOrder: 'Minimum order amount',
    maximumDiscount: 'Maximum discount',
    usageLimit: 'Usage limit',
    startDate: 'Start date',
    expiryDate: 'Expiry date',
    statusActive: 'Active',
    statusInactive: 'Inactive',
    created: 'Created',
    valid: 'Valid',
    invalid: 'Invalid',
    validate: 'Validate',
    validateDesc: 'Check whether a coupon code can be applied to an order.',
    orderAmount: 'Order amount (₹)',
    resultValid: 'This coupon is valid.',
    resultInvalid: 'This coupon cannot be applied.',
    reason: 'Reason',
    discountAmount: 'Discount amount',
    actions: 'Actions',
    view: 'View',
    edit: 'Edit',
    deactivate: 'Deactivate',
    activate: 'Activate',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this coupon?',
    confirmDeleteUsed: 'This coupon has been used and cannot be deleted. Deactivate it instead.',
    saving: 'Saving…',
    createdSuccess: 'Coupon created.',
    updatedSuccess: 'Coupon updated.',
    deletedSuccess: 'Coupon deleted.',
    codeRequired: 'Coupon code is required.',
    codeFormat: 'Use uppercase letters, numbers, hyphens or underscores only.',
    codeExists: 'A coupon with this code already exists.',
    valueRequired: 'Discount value must be greater than zero.',
    percentMax: 'Percentage discount cannot exceed 100%.',
    minOrderInvalid: 'Minimum order amount must be non-negative.',
    maxDiscountInvalid: 'Maximum discount must be non-negative.',
    limitInvalid: 'Usage limit must be a positive integer.',
    dateInvalid: 'Expiry date must be on or after start date.',
    usedCount: 'Times used',
    usageLimitLabel: 'Usage limit',
    isExpired: 'Expired',
    isUsageExceeded: 'Limit reached',
  },
  hi: {
    coupons: 'कूपन और ऑफ़र',
    subtitle: 'छूट कूपन बनाएं, संपादित और प्रबंधित करें। सर्वर-साइड वैलिडेशन दुरुपयोग रोकता है।',
    search: 'कूपन कोड खोजें…',
    status: 'सभी स्थितियां',
    create: 'कूपन बनाएं',
    refresh: 'ताज़ा करें',
    totalCoupons: 'कुल कूपन',
    activeCoupons: 'सक्रिय कूपन',
    couponUsage: 'कूपन उपयोग',
    noCoupons: 'कोई कूपन नहीं मिला।',
    loading: 'कूपन लोड हो रहे हैं…',
    error: 'कूपन लोड करने में असमर्थ।',
    couponCode: 'कूपन कोड',
    discountType: 'छूट का प्रकार',
    percentage: 'प्रतिशत',
    fixed: 'निश्चित राशि',
    discountValue: 'छूट राशि',
    minimumOrder: 'न्यूनतम ऑर्डर राशि',
    maximumDiscount: 'अधिकतम छूट',
    usageLimit: 'उपयोग सीमा',
    startDate: 'प्रारंभ तिथि',
    expiryDate: 'समाप्ति तिथि',
    statusActive: 'सक्रिय',
    statusInactive: 'निष्क्रिय',
    created: 'बनाया गया',
    valid: 'मान्य',
    invalid: 'अमान्य',
    validate: 'सत्यापित करें',
    validateDesc: 'जांचें कि क्या कोई कूपन कोड ऑर्डर पर लागू किया जा सकता है।',
    orderAmount: 'ऑर्डर राशि (₹)',
    resultValid: 'यह कूपन मान्य है।',
    resultInvalid: 'इस कूपन को लागू नहीं किया जा सकता।',
    reason: 'कारण',
    discountAmount: 'छूट राशि',
    actions: 'क्रियाएं',
    view: 'देखें',
    edit: 'संपादित करें',
    deactivate: 'निष्क्रिय करें',
    activate: 'सक्रिय करें',
    delete: 'हटाएं',
    confirmDelete: 'क्या आप वाकई इस कूपन को हटाना चाहते हैं?',
    confirmDeleteUsed: 'इस कूपन का उपयोग किया गया है और इसे हटाया नहीं जा सकता। इसे निष्क्रिय करें।',
    saving: 'सेव हो रहा है…',
    createdSuccess: 'कूपन बन गया।',
    updatedSuccess: 'कूपन अपडेट हो गया।',
    deletedSuccess: 'कूपन हटा दिया गया।',
    codeRequired: 'कूपन कोड आवश्यक है।',
    codeFormat: 'केवल बड़े अक्षर, संख्या, हाइफ़न या अंडरस्कोर का उपयोग करें।',
    codeExists: 'इस कोड के साथ कोई कूपन पहले से मौजूद है।',
    valueRequired: 'छूट राशि शून्य से अधिक होनी चाहिए।',
    percentMax: 'प्रतिशत छूट 100% से अधिक नहीं हो सकती।',
    minOrderInvalid: 'न्यूनतम ऑर्डर राशि गैर-नकारात्मक होनी चाहिए।',
    maxDiscountInvalid: 'अधिकतम छूट गैर-नकारात्मक होनी चाहिए।',
    limitInvalid: 'उपयोग सीमा एक धनात्मक पूर्णांक होनी चाहिए।',
    dateInvalid: 'समाप्ति तिथि प्रारंभ तिथि के बाद या उसी दिन होनी चाहिए।',
    usedCount: 'उपयोग की गई बार',
    usageLimitLabel: 'उपयोग सीमा',
    isExpired: 'समाप्त हो गया',
    isUsageExceeded: 'सीमा समाप्त',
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

export default function CouponManagementPage({ language = 'en' }) {
  const t = I18N[language] || I18N.en;
  const [coupons, setCoupons] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [openForm, setOpenForm] = useState(null); // null | 'create' | { id }
  const [openDelete, setOpenDelete] = useState(null); // coupon id
  const [openValidate, setOpenValidate] = useState(null); // coupon id
  const [form, setForm] = useState({
    couponCode: '',
    discountType: 'percentage',
    discountValue: '',
    minimumOrderAmount: '',
    maximumDiscount: '',
    usageLimit: '',
    startDate: '',
    expiryDate: '',
    status: 'active',
  });
  const [saving, setSaving] = useState(false);
  const [validateResult, setValidateResult] = useState(null);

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
        if (statusFilter) params.set('status', statusFilter);
        const data = await api(`/api/admin/coupons?${params.toString()}`);
        if (active) {
          setCoupons(Array.isArray(data?.coupons) ? data.coupons : []);
          setTotal(Number(data?.total) || 0);
          setError('');
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || t.error);
        setCoupons([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [page, pageSize, query, statusFilter, language, t.error]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  function handleCreate() {
    setForm({ couponCode: '', discountType: 'percentage', discountValue: '', minimumOrderAmount: '', maximumDiscount: '', usageLimit: '', startDate: '', expiryDate: '', status: 'active' });
    setOpenForm('create');
  }

  function handleEdit(coupon) {
    setForm({
      couponCode: coupon.couponCode,
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue ?? ''),
      minimumOrderAmount: coupon.minimumOrderAmount != null ? String(coupon.minimumOrderAmount) : '',
      maximumDiscount: coupon.maximumDiscount != null ? String(coupon.maximumDiscount) : '',
      usageLimit: coupon.usageLimit != null ? String(coupon.usageLimit) : '',
      startDate: coupon.startDate || '',
      expiryDate: coupon.expiryDate || '',
      status: coupon.status,
    });
    setOpenForm({ id: coupon.id });
  }

  function closeForm() { setOpenForm(null); setForm({ couponCode: '', discountType: 'percentage', discountValue: '', minimumOrderAmount: '', maximumDiscount: '', usageLimit: '', startDate: '', expiryDate: '', status: 'active' }); }

  async function submitForm(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const isCreate = openForm === 'create';
      const payload = {
        couponCode: form.couponCode,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minimumOrderAmount: form.minimumOrderAmount === '' ? null : Number(form.minimumOrderAmount),
        maximumDiscount: form.maximumDiscount === '' ? null : Number(form.maximumDiscount),
        usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
        startDate: form.startDate || null,
        expiryDate: form.expiryDate || null,
        status: form.status,
      };
      if (isCreate) {
        await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(payload) });
        setError('');
      } else {
        await api(`/api/admin/coupons/${openForm.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      }
      closeForm();
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(coupon) {
    const next = coupon.status === 'active' ? 'inactive' : 'active';
    try {
      await api(`/api/admin/coupons/${coupon.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    }
  }

  function requestDelete(coupon) { setOpenDelete(coupon.id); }
  async function confirmDelete() {
    if (!openDelete) return;
    try {
      await api(`/api/admin/coupons/${openDelete}`, { method: 'DELETE' });
      setOpenDelete(null);
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    }
  }

  function requestValidate(coupon) { setOpenValidate(coupon.id); setValidateResult(null); }
  async function runValidate() {
    if (!openValidate) return;
    const coupon = coupons.find((c) => c.id === openValidate);
    if (!coupon) return;
    try {
      const result = await api('/api/admin/coupons/validate', { method: 'POST', body: JSON.stringify({ couponCode: coupon.couponCode, orderAmount: 1000 }) });
      setValidateResult(result);
    } catch (err) {
      setError(err.message || t.error);
    }
  }

  return (
    <section className="sa-card">
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">{t.coupons}</span>
          <h1>Coupon management</h1>
          <p>{t.subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="sa-button primary" onClick={handleCreate}><Plus size={13} /> {t.create}</button>
          <button className="sa-button secondary" onClick={() => { setPage(1); setQuery(''); setStatusFilter(''); }}><RefreshCw size={13} /> {t.refresh}</button>
        </div>
      </div>

      {error && <div className="sa-alert error" role="alert">{error}</div>}

      <div className="sa-toolbar">
        <label className="sa-search"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={t.search} /></label>
        <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
          <option value="">{t.status}</option>
          <option value="active">{t.statusActive}</option>
          <option value="inactive">{t.statusInactive}</option>
        </select>
      </div>

      <div className="sa-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.totalCoupons}</span>
          <strong style={{ fontSize: 26 }}>{total.toLocaleString('en-IN')}</strong>
        </div>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.activeCoupons}</span>
          <strong style={{ fontSize: 26 }}>{coupons.filter((c) => c.status === 'active').length}</strong>
        </div>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.couponUsage}</span>
          <strong style={{ fontSize: 26 }}>{coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0)}</strong>
        </div>
      </div>

      {loading ? (
        <div className="sa-empty" role="status">{t.loading}</div>
      ) : total === 0 ? (
        <div className="sa-empty" role="status">{t.noCoupons}</div>
      ) : (
        <section className="sa-table-wrap">
          <div className="sa-table-title"><h2>All coupons <span>{total}</span></h2></div>
          <div className="sa-scroll">
            <table>
              <thead>
                <tr>
                  <th>Code</th><th>Type</th><th>Value</th><th>Min order</th><th>Max discount</th><th>Usage</th><th>Validity</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.id}>
                    <td><strong>{coupon.couponCode}</strong></td>
                    <td><span className={statusTone(coupon.discountType)}>{coupon.discountType}</span></td>
                    <td>{coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : money(coupon.discountValue)}</td>
                    <td>{coupon.minimumOrderAmount != null ? money(coupon.minimumOrderAmount) : '—'}</td>
                    <td>{coupon.maximumDiscount != null ? money(coupon.maximumDiscount) : '—'}</td>
                    <td>{coupon.usedCount} / {coupon.usageLimit ?? '∞'}</td>
                    <td>
                      <small>{coupon.startDate || '—'}</small><br />
                      <small>{coupon.expiryDate || '—'}</small>
                      {coupon.isExpired && <span style={{ color: '#a33b2c', fontSize: 9, fontWeight: 800 }}>{t.isExpired}</span>}
                      {coupon.isUsageExceeded && <span style={{ color: '#a33b2c', fontSize: 9, fontWeight: 800 }}>{t.isUsageExceeded}</span>}
                    </td>
                    <td><span className={statusTone(coupon.status)}>{coupon.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="sa-button secondary" title="View" onClick={() => requestValidate(coupon)}><Copy size={12} /></button>
                        <button className="sa-button secondary" title="Edit" onClick={() => handleEdit(coupon)}><XCircle size={12} /></button>
                        <button className="sa-button secondary" title={coupon.status === 'active' ? t.deactivate : t.activate} onClick={() => toggleStatus(coupon)}>
                          {coupon.status === 'active' ? t.deactivate : t.activate}
                        </button>
                        <button className="sa-button secondary" title="Delete" onClick={() => requestDelete(coupon)} style={{ color: '#a33b2c' }}>🗑️</button>
                      </div>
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

      {openForm && (
        <div className="sa-modal-backdrop" onMouseDown={closeForm}>
          <div className="sa-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="sa-modal-head">
              <div><span className="sa-eyebrow">{openForm === 'create' ? t.create : t.edit}</span><h2>{openForm === 'create' ? t.create : t.edit}</h2></div>
              <button onClick={closeForm}><X size={18} /></button>
            </div>
            <form onSubmit={submitForm} style={{ display: 'grid', gap: 12 }}>
              <div className="sa-detail-grid">
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.couponCode}</label><input value={form.couponCode} onChange={(event) => setForm({ ...form, couponCode: event.target.value.toUpperCase() })} placeholder="SAVE20" /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.discountType}</label><select value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value })}><option value="percentage">{t.percentage}</option><option value="fixed">{t.fixed}</option></select></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.discountValue}</label><input type="number" value={form.discountValue} onChange={(event) => setForm({ ...form, discountValue: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.minimumOrder}</label><input type="number" value={form.minimumOrderAmount} onChange={(event) => setForm({ ...form, minimumOrderAmount: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.maximumDiscount}</label><input type="number" value={form.maximumDiscount} onChange={(event) => setForm({ ...form, maximumDiscount: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.usageLimit}</label><input type="number" value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.startDate}</label><input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.expiryDate}</label><input type="date" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.status}</label><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="active">{t.statusActive}</option><option value="inactive">{t.statusInactive}</option></select></div>
              </div>
              {error && <div className="sa-alert error" role="alert">{error}</div>}
              <div className="sa-modal-actions" style={{ marginTop: 10, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="sa-button secondary" onClick={closeForm}>{t.edit && 'Cancel'}</button>
                <button type="submit" className="sa-button primary" disabled={saving}>{saving ? t.saving : (openForm === 'create' ? t.create : 'Save changes')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {openDelete && (
        <div className="sa-modal-backdrop" onMouseDown={() => setOpenDelete(null)}>
          <div className="sa-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="sa-modal-head"><div><span className="sa-eyebrow">{t.delete}</span><h2>{t.delete}</h2></div><button onClick={() => setOpenDelete(null)}><X size={18} /></button></div>
            <div className="sa-detail-card">{t.confirmDelete}</div>
            <div className="sa-modal-actions" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="sa-button secondary" onClick={() => setOpenDelete(null)}>Cancel</button>
              <button className="sa-button primary" onClick={confirmDelete} style={{ color: '#fff', background: '#a33b2c' }}>{t.delete}</button>
            </div>
          </div>
        </div>
      )}

      {openValidate && (
        <div className="sa-modal-backdrop" onMouseDown={() => setOpenValidate(null)}>
          <div className="sa-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="sa-modal-head"><div><span className="sa-eyebrow">{t.validate}</span><h2>{t.validate}</h2></div><button onClick={() => setOpenValidate(null)}><X size={18} /></button></div>
            <div className="sa-detail-card">
              <div style={{ display: 'grid', gap: 10 }}>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.couponCode}</label><span>{coupons.find((c) => c.id === openValidate)?.couponCode}</span></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.orderAmount}</label><input type="number" value="1000" readOnly /></div>
                <button className="sa-button secondary" onClick={runValidate} disabled={saving}>{t.validate}</button>
                {validateResult && (
                  <div style={{ border: '1px solid #e0e7df', borderRadius: 7, padding: 12, background: validateResult.valid ? '#edf6da' : '#fdf3f3' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: validateResult.valid ? '#568021' : '#a33b2c' }}>{validateResult.valid ? t.resultValid : t.resultInvalid}</div>
                    {!validateResult.valid && <div style={{ fontSize: 10, color: '#829087', marginTop: 4 }}>{validateResult.reason}</div>}
                    {validateResult.valid && <div style={{ fontSize: 11, marginTop: 4 }}>{t.discountAmount}: {money(validateResult.discountAmount)}</div>}
                  </div>
                )}
              </div>
            </div>
            <div className="sa-modal-actions"><button className="sa-button secondary" onClick={() => setOpenValidate(null)}>{t.close}</button></div>
          </div>
        </div>
      )}
    </section>
  );
}
