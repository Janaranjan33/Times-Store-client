import { useEffect, useState } from 'react';
import { api } from '../../services/api.js';
import AddressFields from './AddressFields.jsx';
import { emptyAddress, formatAddress, parseAddress } from './address.js';

const formatMoney = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

export default function ProfilePage({ user, onUserUpdate, onLogout, onShop }) {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState({ ...emptyAddress, ...parseAddress(user.address), name: user.name || '', contactNumber: user.contactNumber || '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    api('/auth/orders').then(({ orders: result }) => {
      if (mounted) setOrders(result);
    }).catch((error) => {
      if (mounted) setOrdersError(error.message);
    }).finally(() => {
      if (mounted) setLoadingOrders(false);
    });
    return () => { mounted = false; };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const { user: updatedUser } = await api('/auth/profile', { method: 'PATCH', body: JSON.stringify({ name: fields.name, address: formatAddress(fields), contactNumber: fields.contactNumber }) });
      onUserUpdate(updatedUser);
      setFields({ ...emptyAddress, ...parseAddress(updatedUser.address), name: updatedUser.name, contactNumber: updatedUser.contactNumber });
      setEditing(false);
      setMessage('Your details have been updated.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  const updateField = (event) => setFields((current) => ({ ...current, [event.target.name]: event.target.value }));

  return <main className="profile-page">
    <div className="profile-hero"><div className="eyebrow">YOUR MOMENTUM ACCOUNT</div><h1>Your time,<br /><em>your place.</em></h1><p>Everything you love, thoughtfully kept together.</p><span className="profile-hero-mark">M</span></div>
    <div className="profile-content"><div className="profile-greeting"><div className="profile-avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</div><div><span className="eyebrow">GOOD TO SEE YOU</span><h2>{user.name}</h2></div><button className="logout-button" onClick={onLogout}>Sign out <span>↗</span></button></div>
      {message && <div className="profile-message" role="status">{message}</div>}
      <section className="profile-details-card"><div className="profile-section-heading"><div><div className="eyebrow">THE DETAILS</div><h2>Your information</h2></div><button className="profile-edit-button" onClick={() => { setEditing((value) => !value); setMessage(''); }}>{editing ? 'Cancel' : 'Edit details'}</button></div>
        {editing ? <form className="profile-edit-form" onSubmit={saveProfile}><label>Full name<input name="name" value={fields.name} onChange={updateField} required minLength={2} maxLength={100} /></label><fieldset className="profile-address-fieldset"><legend>Delivery address</legend><AddressFields value={fields} onChange={updateField} /></fieldset><label>Contact number<input name="contactNumber" type="tel" value={fields.contactNumber} onChange={updateField} maxLength={32} placeholder="Add your phone number" /></label><button className="button button-dark" disabled={saving}>{saving ? 'Saving…' : 'Save changes'} <span>→</span></button></form> : <div className="profile-detail-grid"><ProfileField label="Name" value={user.name} /><ProfileField label="Gmail address" value={user.email} /><ProfileField label="Address" value={user.address || 'Add an address to make your next order easier.'} /><ProfileField label="Contact number" value={user.contactNumber || 'Add a contact number'} /></div>}
      </section>
      <section className="profile-orders"><div className="profile-section-heading"><div><div className="eyebrow">MADE FOR YOUR EVERYDAY</div><h2>My orders</h2></div><button className="profile-edit-button" onClick={onShop}>Explore the collection <span>→</span></button></div>
        {loadingOrders ? <div className="profile-orders-empty">Gathering your order history…</div> : ordersError ? <div className="profile-orders-empty">{ordersError}</div> : orders.length ? <div className="profile-order-list">{orders.map((order) => <article className="profile-order-row" key={order._id}><span className="profile-order-number">{order.orderNumber}</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><span className={`profile-order-status ${order.status}`}>{order.status}</span><strong>{formatMoney(order.total, order.currency)}</strong></article>)}</div> : <div className="profile-orders-empty"><span className="empty-page-icon">✳</span><h3>Your story starts with a first order.</h3><p>When you find the right piece, we’ll keep all its details here.</p><button className="text-link" onClick={onShop}>Find your favorite <span>→</span></button></div>}
      </section>
      <div className="profile-bottom-note">Thank you for making room for things made to stay.</div>
    </div>
  </main>;
}

function ProfileField({ label, value }) {
  return <div className="profile-field"><span>{label}</span><strong>{value}</strong></div>;
}
