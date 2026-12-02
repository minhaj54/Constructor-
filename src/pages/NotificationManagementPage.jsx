import { useEffect, useState } from 'react';
import { Bell, Mail, RefreshCw, Search, X, XCircle } from 'lucide-react';

const I18N = {
  en: {
    notifications: 'Notifications',
    subtitle: 'Compose and track platform notifications across customers, sellers and admins.',
    search: 'Search notifications…',
    type: 'All types',
    read: 'Read/unread',
    all: 'All',
    unread: 'Unread',
    readLabel: 'Read',
    create: 'Compose notification',
    refresh: 'Refresh',
    totalNotifications: 'Total notifications',
    noNotifications: 'No notifications found.',
    loading: 'Loading notifications…',
    error: 'Unable to load notifications.',
    user: 'User',
    typeLabel: 'Type',
    title: 'Title',
    message: 'Message',
    created: 'Created',
    language: 'Language',
    languageEn: 'English',
    languageHi: 'Hindi',
    actions: 'Actions',
    markRead: 'Mark read',
    markUnread: 'Mark unread',
    edit: 'Edit',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this notification?',
    saving: 'Saving…',
    createdSuccess: 'Notification created.',
    updatedSuccess: 'Notification updated.',
    deletedSuccess: 'Notification deleted.',
    userRequired: 'A valid user is required.',
    titleRequired: 'Notification title is required.',
    messageRequired: 'Notification message is required.',
    order: 'Order updates',
    product: 'Seller updates',
    payment: 'Payment updates',
    delivery: 'Delivery updates',
    system: 'Account updates',
  },
  hi: {
    notifications: 'अधिसूचनाएं',
    subtitle: 'ग्राहकों, विक्रेताओं और प्रशासकों के लिए प्लेटफ़ॉर्म अधिसूचनाएं तैयार करें और ट्रैक करें।',
    search: 'अधिसूचनाएं खोजें…',
    type: 'सभी प्रकार',
    read: 'पढ़ा/अपठित',
    all: 'सभी',
    unread: 'अपठित',
    readLabel: 'पढ़ा गया',
    create: 'अधिसूचना तैयार करें',
    refresh: 'ताज़ा करें',
    totalNotifications: 'कुल अधिसूचनाएं',
    noNotifications: 'कोई अधिसूचना नहीं मिली।',
    loading: 'अधिसूचनाएं लोड हो रही हैं…',
    error: 'अधिसूचनाएं लोड करने में असमर्थ।',
    user: 'उपयोगकर्ता',
    typeLabel: 'प्रकार',
    title: 'शीर्षक',
    message: 'संदेश',
    created: 'बनाया गया',
    language: 'भाषा',
    languageEn: 'अंग्रेज़ी',
    languageHi: 'हिंदी',
    actions: 'क्रियाएं',
    markRead: 'पढ़ा चिह्नित करें',
    markUnread: 'अपठित चिह्नित करें',
    edit: 'संपादित करें',
    delete: 'हटाएं',
    confirmDelete: 'क्या आप वाकई इस अधिसूचना को हटाना चाहते हैं?',
    saving: 'सेव हो रहा है…',
    createdSuccess: 'अधिसूचना बन गई।',
    updatedSuccess: 'अधिसूचना अपडेट हो गई।',
    deletedSuccess: 'अधिसूचना हटा दी गई।',
    userRequired: 'एक वैध उपयोगकर्ता आवश्यक है।',
    titleRequired: 'अधिसूचना शीर्षक आवश्यक है।',
    messageRequired: 'अधिसूचना संदेश आवश्यक है।',
    order: 'ऑर्डर अपडेट',
    product: 'विक्रेता अपडेट',
    payment: 'भुगतान अपडेट',
    delivery: 'डिलीवरी अपडेट',
    system: 'खाता अपडेट',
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

const TYPES = [
  { value: 'order', labelEn: 'Order updates', labelHi: 'ऑर्डर अपडेट' },
  { value: 'product', labelEn: 'Seller updates', labelHi: 'विक्रेता अपडेट' },
  { value: 'payment', labelEn: 'Payment updates', labelHi: 'भुगतान अपडेट' },
  { value: 'delivery', labelEn: 'Delivery updates', labelHi: 'डिलीवरी अपडेट' },
  { value: 'system', labelEn: 'Account updates', labelHi: 'खाता अपडेट' },
];

export default function NotificationManagementPage({ language = 'en' }) {
  const t = I18N[language] || I18N.en;
  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [readFilter, setReadFilter] = useState('all');
  const [openForm, setOpenForm] = useState(null); // null | 'create' | { id }
  const [openDelete, setOpenDelete] = useState(null);
  const [form, setForm] = useState({ userId: '', type: 'system', title: '', message: '', referenceId: '', referenceType: '' });
  const [saving, setSaving] = useState(false);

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
        if (typeFilter) params.set('type', typeFilter);
        if (readFilter !== 'all') params.set('isRead', readFilter === 'read' ? 'true' : 'false');
        const data = await api(`/api/admin/notifications?${params.toString()}`);
        if (active) {
          setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
          setTotal(Number(data?.total) || 0);
          setError('');
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || t.error);
        setNotifications([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [page, pageSize, query, typeFilter, readFilter, language, t.error]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  function handleCreate() {
    setForm({ userId: '', type: 'system', title: '', message: '', referenceId: '', referenceType: '' });
    setOpenForm('create');
  }

  function handleEdit(notification) {
    setForm({
      userId: String(notification.userId),
      type: notification.type,
      title: notification.title,
      message: notification.message,
      referenceId: notification.referenceId != null ? String(notification.referenceId) : '',
      referenceType: notification.referenceType || '',
    });
    setOpenForm({ id: notification.id });
  }

  function closeForm() {
    setOpenForm(null);
    setForm({ userId: '', type: 'system', title: '', message: '', referenceId: '', referenceType: '' });
  }

  async function submitForm(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        userId: Number(form.userId),
        type: form.type,
        title: form.title,
        message: form.message,
        referenceId: form.referenceId === '' ? null : Number(form.referenceId),
        referenceType: form.referenceType || null,
      };
      if (openForm === 'create') {
        await api('/api/admin/notifications', { method: 'POST', body: JSON.stringify(payload) });
      } else {
        await api(`/api/admin/notifications/${openForm.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      }
      closeForm();
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    } finally {
      setSaving(false);
    }
  }

  async function toggleRead(notification) {
    try {
      await api(`/api/admin/notifications/${notification.id}`, { method: 'PATCH', body: JSON.stringify({ isRead: !notification.isRead }) });
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    }
  }

  function requestDelete(id) { setOpenDelete(id); }
  async function confirmDelete() {
    if (!openDelete) return;
    try {
      await api(`/api/admin/notifications/${openDelete}`, { method: 'DELETE' });
      setOpenDelete(null);
      setPage(1);
    } catch (err) {
      setError(err.message || t.error);
    }
  }

  function typeLabel(value) {
    const item = TYPES.find((t2) => t2.value === value);
    if (!item) return value;
    return language === 'hi' ? item.labelHi : item.labelEn;
  }

  return (
    <section className="sa-card">
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">{t.notifications}</span>
          <h1>Notification management</h1>
          <p>{t.subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="sa-button primary" onClick={handleCreate}><Bell size={13} /> {t.create}</button>
          <button className="sa-button secondary" onClick={() => { setPage(1); setQuery(''); setTypeFilter(''); setReadFilter('all'); }}><RefreshCw size={13} /> {t.refresh}</button>
        </div>
      </div>

      {error && <div className="sa-alert error" role="alert">{error}</div>}

      <div className="sa-toolbar">
        <label className="sa-search"><Search size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={t.search} /></label>
        <select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}>
          <option value="">{t.type}</option>
          {TYPES.map((type) => (<option key={type.value} value={type.value}>{language === 'hi' ? type.labelHi : type.labelEn}</option>))}
        </select>
        <select value={readFilter} onChange={(event) => { setReadFilter(event.target.value); setPage(1); }}>
          <option value="all">{t.all}</option>
          <option value="read">{t.readLabel}</option>
          <option value="unread">{t.unread}</option>
        </select>
      </div>

      <div className="sa-stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 18 }}>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.totalNotifications}</span>
          <strong style={{ fontSize: 26 }}>{total.toLocaleString('en-IN')}</strong>
        </div>
        <div className="sa-stat-card" style={{ border: '1px solid #e0e7df', borderRadius: 8, padding: 14, background: '#fff' }}>
          <span className="sa-eyebrow" style={{ fontSize: 9 }}>{t.unread}</span>
          <strong style={{ fontSize: 26 }}>{unreadCount}</strong>
        </div>
      </div>

      {loading ? (
        <div className="sa-empty" role="status">{t.loading}</div>
      ) : total === 0 ? (
        <div className="sa-empty" role="status">{t.noNotifications}</div>
      ) : (
        <section className="sa-table-wrap">
          <div className="sa-table-title"><h2>All notifications <span>{total}</span></h2></div>
          <div className="sa-scroll">
            <table>
              <thead>
                <tr>
                  <th>User</th><th>Type</th><th>Title</th><th>Message</th><th>Read</th><th>Language</th><th>Created</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notification) => (
                  <tr key={notification.id}>
                    <td>#{notification.userId}</td>
                    <td><span className={statusTone(notification.type)}>{typeLabel(notification.type)}</span></td>
                    <td><strong>{notification.title}</strong></td>
                    <td>{notification.message}</td>
                    <td><span className={statusTone(notification.isRead ? 'read' : 'unread')}>{notification.isRead ? t.readLabel : t.unread}</span></td>
                    <td>{notification.language || t.languageEn}</td>
                    <td><small>{notification.createdAt ? new Date(notification.createdAt).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN') : '—'}</small></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button className="sa-button secondary" title={notification.isRead ? t.markUnread : t.markRead} onClick={() => toggleRead(notification)}>
                          {notification.isRead ? t.markUnread : t.markRead}
                        </button>
                        <button className="sa-button secondary" title="Edit" onClick={() => handleEdit(notification)}><XCircle size={12} /></button>
                        <button className="sa-button secondary" title="Delete" onClick={() => requestDelete(notification.id)} style={{ color: '#a33b2c' }}>🗑️</button>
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
              <div><span className="sa-eyebrow">{t.create}</span><h2>{t.create}</h2></div>
              <button onClick={closeForm}><X size={18} /></button>
            </div>
            <form onSubmit={submitForm} style={{ display: 'grid', gap: 12 }}>
              <div className="sa-detail-grid">
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.user}</label><input type="number" value={form.userId} onChange={(event) => setForm({ ...form, userId: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.typeLabel}</label><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>{TYPES.map((type) => (<option key={type.value} value={type.value}>{language === 'hi' ? type.labelHi : type.labelEn}</option>))}</select></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.title}</label><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.message}</label><textarea value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} rows="3" /></div>
                <div><label style={{ fontSize: 11, fontWeight: 800, color: '#647168' }}>{t.language}</label><select value={form.language || 'en'} onChange={(event) => setForm({ ...form, language: event.target.value })}><option value="en">{t.languageEn}</option><option value="hi">{t.languageHi}</option></select></div>
              </div>
              {error && <div className="sa-alert error" role="alert">{error}</div>}
              <div className="sa-modal-actions" style={{ marginTop: 10, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="sa-button secondary" onClick={closeForm}>Cancel</button>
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
    </section>
  );
}
