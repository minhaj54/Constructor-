import { useCallback, useEffect, useState } from 'react';
import { Check, Plus, ShieldCheck, X } from 'lucide-react';

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  let data = null;
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  return { ok: response.ok, status: response.status, data };
}

const labelStyle = { display: 'grid', gap: 6, fontSize: 12, fontWeight: 700 };
const inputStyle = { padding: '9px 11px', border: '1px solid #d9ddd8', borderRadius: 8, fontSize: 13, minWidth: 0 };

function useAdminSession() {
  const [state, setState] = useState({ status: 'loading', admin: null });
  useEffect(() => {
    let active = true;
    requestJson('/api/admin/me')
      .then(({ ok, status, data }) => {
        if (!active) return;
        if (ok) setState({ status: 'ready', admin: data });
        else if (status === 401 || status === 403) setState({ status: 'unauthenticated', admin: null });
        else setState({ status: 'unavailable', admin: null });
      })
      .catch(() => {
        if (active) setState({ status: 'unavailable', admin: null });
      });
    return () => {
      active = false;
    };
  }, []);
  return [state, setState];
}

function AdminLogin({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const { ok, data } = await requestJson('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setSaving(false);
    if (!ok) {
      setError(data?.error || 'Admin sign-in failed.');
      return;
    }
    onSuccess();
  }

  return (
    <section className="sa-card" style={{ maxWidth: 420 }}>
      <div className="sa-card-heading">
        <div>
          <h2><ShieldCheck size={16} /> Admin sign-in</h2>
          <p>Verified administrator access is required to manage brands and subcategories.</p>
        </div>
      </div>
      <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        <label style={labelStyle}>Email
          <input style={inputStyle} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label style={labelStyle}>Password
          <input style={inputStyle} type="password" required value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        {error && <p className="sp-image-error" role="alert">{error}</p>}
        <button className="sa-button primary" type="submit" disabled={saving}>{saving ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section>
  );
}

function BrandsPanel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ name: '', slug: '', logoUrl: '', status: 'active' });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const { ok, status, data } = await requestJson('/api/admin/brands');
    if (!ok) {
      if (status === 503) {
        setSchemaReady(false);
        setItems([]);
      } else {
        setError(data?.error || 'Unable to load brands.');
      }
      setLoading(false);
      return;
    }
    setSchemaReady(true);
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Brand name is required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    const editing = editingId !== null;
    const { ok, data } = await requestJson(editing ? `/api/admin/brands/${editingId}` : '/api/admin/brands', {
      method: editing ? 'PATCH' : 'POST',
      body: JSON.stringify({ name: form.name, slug: form.slug, logoUrl: form.logoUrl, status: form.status }),
    });
    setSaving(false);
    if (!ok) {
      setError(data?.error || 'Unable to save brand.');
      return;
    }
    setNotice(editing ? 'Brand updated.' : 'Brand added.');
    setForm({ name: '', slug: '', logoUrl: '', status: 'active' });
    setEditingId(null);
    await load();
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ name: item.name, slug: item.slug, logoUrl: item.logoUrl || '', status: item.status });
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ name: '', slug: '', logoUrl: '', status: 'active' });
    setError('');
  }

  async function toggleStatus(item) {
    const next = item.status === 'active' ? 'inactive' : 'active';
    const { ok, data } = await requestJson(`/api/admin/brands/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (!ok) {
      setError(data?.error || 'Unable to update brand status.');
      return;
    }
    setNotice(`${item.name} ${next === 'active' ? 'activated' : 'deactivated'}.`);
    await load();
  }

  if (!schemaReady) {
    return <section className="sa-card"><h2>Brands</h2><p>Brand management is unavailable until the database migration is applied.</p></section>;
  }

  return (
    <>
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">Catalog taxonomy</span>
          <h1>Brands</h1>
          <p>Add, edit, activate or deactivate marketplace brands.</p>
        </div>
        <button className="sa-button primary" onClick={cancelEdit}><Plus size={15} /> New brand</button>
      </div>
      {notice && <p className="sp-image-success" role="status"><Check size={14} /> {notice}</p>}
      <div className="sa-generic-grid">
        <section className="sa-card">
          <div className="sa-card-heading"><div><h2>{editingId ? 'Edit brand' : 'Add brand'}</h2><p>Brand names are de-duplicated case-insensitively.</p></div>{editingId && <button className="sa-icon-button" onClick={cancelEdit}><X size={16} /></button>}</div>
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            <label style={labelStyle}>Name
              <input style={inputStyle} required maxLength="150" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label style={labelStyle}>Slug (optional)
              <input style={inputStyle} maxLength="180" placeholder="auto-generated from name" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
            </label>
            <label style={labelStyle}>Logo URL (optional)
              <input style={inputStyle} type="url" maxLength="500" placeholder="https://example.com/logo.png" value={form.logoUrl} onChange={(event) => setForm({ ...form, logoUrl: event.target.value })} />
            </label>
            <label style={labelStyle}>Status
              <select style={inputStyle} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            {error && <p className="sp-image-error" role="alert">{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="sa-button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save brand' : 'Add brand'}</button>
              {editingId && <button className="sa-button secondary" type="button" onClick={cancelEdit}>Cancel</button>}
            </div>
          </form>
        </section>
        <section className="sa-card sa-table-wrap">
          <div className="sa-table-title"><h2>All brands <span>{items.length}</span></h2></div>
          <div className="sa-scroll">
            <table>
              <thead><tr><th>Name</th><th>Slug</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan="4">Loading brands…</td></tr> : items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.slug}</td>
                    <td><span className={`sa-status sa-status-${item.status}`}>{item.status}</span></td>
                    <td>
                      <div className="sa-row-actions">
                        <button title="Edit" onClick={() => startEdit(item)}><PencilIcon /></button>
                        <button title={item.status === 'active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(item)}>{item.status === 'active' ? <X size={14} /> : <Check size={14} />}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && !items.length && <tr><td colSpan="4">No brands yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

function SubcategoriesPanel() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ categoryId: '', name: '', slug: '', status: 'active' });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [subs, cats] = await Promise.all([
      requestJson('/api/admin/subcategories'),
      requestJson('/api/categories'),
    ]);
    if (!subs.ok) {
      if (subs.status === 503) {
        setSchemaReady(false);
        setItems([]);
      } else {
        setError(subs.data?.error || 'Unable to load subcategories.');
      }
      setLoading(false);
      return;
    }
    setSchemaReady(true);
    setItems(Array.isArray(subs.data) ? subs.data : []);
    setCategories(Array.isArray(cats.data) ? cats.data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event) {
    event.preventDefault();
    if (!form.categoryId) {
      setError('Choose a category.');
      return;
    }
    if (!form.name.trim()) {
      setError('Subcategory name is required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    const editing = editingId !== null;
    const { ok, data } = await requestJson(editing ? `/api/admin/subcategories/${editingId}` : '/api/admin/subcategories', {
      method: editing ? 'PATCH' : 'POST',
      body: JSON.stringify(editing
        ? { name: form.name, slug: form.slug, status: form.status }
        : { categoryId: Number(form.categoryId), name: form.name, slug: form.slug, status: form.status }),
    });
    setSaving(false);
    if (!ok) {
      setError(data?.error || 'Unable to save subcategory.');
      return;
    }
    setNotice(editing ? 'Subcategory updated.' : 'Subcategory added.');
    setForm({ categoryId: '', name: '', slug: '', status: 'active' });
    setEditingId(null);
    await load();
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({ categoryId: String(item.categoryId), name: item.name, slug: item.slug, status: item.status });
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ categoryId: '', name: '', slug: '', status: 'active' });
    setError('');
  }

  async function toggleStatus(item) {
    const next = item.status === 'active' ? 'inactive' : 'active';
    const { ok, data } = await requestJson(`/api/admin/subcategories/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (!ok) {
      setError(data?.error || 'Unable to update subcategory status.');
      return;
    }
    setNotice(`${item.name} ${next === 'active' ? 'activated' : 'deactivated'}.`);
    await load();
  }

  if (!schemaReady) {
    return <section className="sa-card"><h2>Subcategories</h2><p>Subcategory management is unavailable until the database migration is applied.</p></section>;
  }

  return (
    <>
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">Catalog taxonomy</span>
          <h1>Subcategories</h1>
          <p>Add, edit, activate or deactivate subcategories within a category.</p>
        </div>
        <button className="sa-button primary" onClick={cancelEdit}><Plus size={15} /> New subcategory</button>
      </div>
      {notice && <p className="sp-image-success" role="status"><Check size={14} /> {notice}</p>}
      <div className="sa-generic-grid">
        <section className="sa-card">
          <div className="sa-card-heading"><div><h2>{editingId ? 'Edit subcategory' : 'Add subcategory'}</h2><p>Subcategory names are unique within their category.</p></div>{editingId && <button className="sa-icon-button" onClick={cancelEdit}><X size={16} /></button>}</div>
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            <label style={labelStyle}>Category
              <select style={inputStyle} required disabled={editingId !== null} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                <option value="">Select category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label style={labelStyle}>Name
              <input style={inputStyle} required maxLength="150" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label style={labelStyle}>Slug (optional)
              <input style={inputStyle} maxLength="180" placeholder="auto-generated from name" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
            </label>
            <label style={labelStyle}>Status
              <select style={inputStyle} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            {error && <p className="sp-image-error" role="alert">{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="sa-button primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save subcategory' : 'Add subcategory'}</button>
              {editingId && <button className="sa-button secondary" type="button" onClick={cancelEdit}>Cancel</button>}
            </div>
          </form>
        </section>
        <section className="sa-card sa-table-wrap">
          <div className="sa-table-title"><h2>All subcategories <span>{items.length}</span></h2></div>
          <div className="sa-scroll">
            <table>
              <thead><tr><th>Name</th><th>Category</th><th>Slug</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan="5">Loading subcategories…</td></tr> : items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.categoryName}</td>
                    <td>{item.slug}</td>
                    <td><span className={`sa-status sa-status-${item.status}`}>{item.status}</span></td>
                    <td>
                      <div className="sa-row-actions">
                        <button title="Edit" onClick={() => startEdit(item)}><PencilIcon /></button>
                        <button title={item.status === 'active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(item)}>{item.status === 'active' ? <X size={14} /> : <Check size={14} />}</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && !items.length && <tr><td colSpan="5">No subcategories yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}

function PencilIcon() {
  return <span aria-hidden="true">✎</span>;
}

export default function AdminCatalogManager({ mode = 'brands' }) {
  const [session, setSession] = useAdminSession();

  if (session.status === 'loading') {
    return <section className="sa-card"><p>Checking admin access…</p></section>;
  }
  if (session.status === 'unauthenticated') {
    return <AdminLogin onSuccess={() => setSession({ status: 'ready', admin: null })} />;
  }
  if (session.status === 'unavailable') {
    return <section className="sa-card"><h2>Admin service unavailable</h2><p>The admin catalog service could not be reached. Please try again later.</p></section>;
  }
  return mode === 'subcategories' ? <SubcategoriesPanel /> : <BrandsPanel />;
}