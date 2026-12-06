import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import './admin.css';

const blankProduct = {
  name: '', sku: '', type: '', price: '', stock: '', category: 'Watches',
  tone: 'sand', badge: '', image: '/assets/watch-meridian.jpg',
};

export default function AdminProductManager({ onBack, onCatalogChanged }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(blankProduct);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { products: result } = await api('/admin/products');
      setProducts(result);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const startCreate = () => {
    setEditingId(null);
    setForm(blankProduct);
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setForm({ name: product.name, sku: product.sku, type: product.type, price: product.price, stock: product.stock, category: product.category, tone: product.tone, badge: product.badge || '', image: product.image });
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api(editingId ? `/admin/products/${editingId}` : '/admin/products', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock) }),
      });
      await loadProducts();
      await onCatalogChanged();
      setFormOpen(false);
      setNotice(editingId ? 'Product details saved.' : 'Product added to the catalog.');
      setEditingId(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (product) => {
    setError('');
    setNotice('');
    try {
      await api(`/admin/products/${product.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !product.isActive }) });
      await loadProducts();
      await onCatalogChanged();
      setNotice(product.isActive ? 'Product archived from the storefront.' : 'Product restored to the storefront.');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return <div className="admin-product-manager">
    <div className="admin-product-heading"><div><button className="admin-back-link" onClick={onBack}>← &nbsp; Overview</button><div className="admin-panel-kicker">CATALOG</div><h1>Products</h1><p>Product records are stored in MongoDB.</p></div><button className="admin-create-button" onClick={startCreate}>＋ &nbsp; Add product</button></div>
    {notice && <div className="admin-product-notice" role="status">{notice}</div>}
    {error && !formOpen && <div className="admin-product-error" role="alert">{error}<button onClick={loadProducts}>Try again</button></div>}
    {formOpen && <form className="admin-product-form" onSubmit={submit}>
      <div className="admin-form-title"><div><div className="admin-panel-kicker">{editingId ? 'EDIT RECORD' : 'NEW CATALOG RECORD'}</div><h2>{editingId ? 'Update product' : 'Add a product'}</h2></div><button type="button" className="admin-form-close" onClick={() => setFormOpen(false)} aria-label="Close product form">×</button></div>
      <div className="admin-form-grid">
        <label>Product name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} maxLength={120} /></label>
        <label>SKU<input value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} required minLength={2} maxLength={40} pattern="[A-Za-z0-9_-]+" /></label>
        <label>Short description<input value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} required minLength={2} maxLength={120} /></label>
        <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option>Watches</option><option>Wall clocks</option></select></label>
        <label>Price (INR)<input type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required min="1" max="4999" step="1" /></label>
        <label>Units in stock<input type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required min="1" max="4999" step="1" /></label>
        <label>Image asset path<input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} required pattern="/assets/[A-Za-z0-9_.-]+\.(jpg|svg)" /><small>Use a JPG or SVG file under client/public/assets.</small></label>
        <label>Badge <span className="optional-label">OPTIONAL</span><input value={form.badge} onChange={(event) => setForm({ ...form, badge: event.target.value })} maxLength={30} placeholder="NEW ARRIVAL" /></label>
        <label>Card tone<select value={form.tone} onChange={(event) => setForm({ ...form, tone: event.target.value })}><option value="sand">Sand</option><option value="stone">Stone</option><option value="olive">Olive</option><option value="clay">Clay</option></select></label>
      </div>
      {error && <div className="admin-product-error" role="alert">{error}</div>}
      <div className="admin-form-actions"><button type="button" className="admin-cancel-button" onClick={() => setFormOpen(false)}>Cancel</button><button className="admin-create-button" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create product'}</button></div>
    </form>}
    <div className="admin-products-table-wrap"><table className="admin-products-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th className="align-right">ACTIONS</th></tr></thead><tbody>{loading ? <tr><td colSpan="6" className="admin-products-loading">Loading catalog…</td></tr> : products.map((product) => <tr key={product.id}><td><span className="admin-product-name"><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.category} · {product.type}</small></span></span></td><td>{product.sku}</td><td>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(product.price)}</td><td>{product.stock}</td><td><span className={`status-pill ${product.isActive ? 'paid' : 'cancelled'}`}><i />{product.isActive ? 'Active' : 'Archived'}</span></td><td className="align-right admin-product-actions"><button onClick={() => startEdit(product)}>Edit</button><button onClick={() => setActive(product)}>{product.isActive ? 'Archive' : 'Restore'}</button></td></tr>)}</tbody></table></div>
  </div>;
}
