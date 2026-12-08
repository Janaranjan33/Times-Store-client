import { useState } from 'react';
import { api } from '../../services/api.js';
import AddressFields from '../auth/AddressFields.jsx';
import { emptyAddress, formatAddress, parseAddress } from '../auth/address.js';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

export default function PaymentPage({ user, items, onBack, onComplete }) {
  const [address, setAddress] = useState(() => ({ ...emptyAddress, ...parseAddress(user.address) }));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const placeOrder = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: formatAddress(address),
          items: items.map((item) => ({ productId: item.id, quantity: item.quantity })),
        }),
      });
      onComplete(order);
    } catch (requestError) {
      setError(requestError.message || 'We could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return <main className="inner-page payment-page">
    <div className="inner-page-heading"><div className="eyebrow">A FEW FINAL DETAILS</div><h1>Delivery &amp; <em>payment.</em></h1><p>Your pieces will be carefully prepared and sent to your door.</p></div>
    <div className="payment-layout">
      <form className="payment-form" onSubmit={placeOrder}>
        <section className="payment-panel"><div className="payment-step"><span>01</span><div><h2>Delivery address</h2><p>Where should we send your order?</p></div></div><AddressFields value={address} requiredFields onChange={(event) => setAddress((current) => ({ ...current, [event.target.name]: event.target.value }))} /><div className="payment-recipient"><span>{user.name}</span><span>{user.email}</span></div></section>
        <section className="payment-panel"><div className="payment-step"><span>02</span><div><h2>Payment method</h2><p>Choose how you would like to pay.</p></div></div><label className="payment-method selected"><input type="radio" checked readOnly /><span className="payment-method-mark">₹</span><span><strong>Cash on delivery</strong><small>Pay in cash when your order arrives.</small></span><span className="payment-selected-mark">✓</span></label><div className="payment-unavailable"><span>Card, UPI &amp; net banking</span><small>Online payments will be available soon.</small></div></section>
        {error && <div className="payment-error" role="alert">{error}</div>}
        <div className="payment-form-actions"><button className="text-link" type="button" onClick={onBack}>Back to your bag <span>←</span></button><button className="button button-dark" type="submit" disabled={submitting || !items.length}>{submitting ? 'Placing your order…' : `Place order · ${money(subtotal)}`} <span>→</span></button></div>
      </form>
      <aside className="payment-summary"><span className="eyebrow">YOUR ORDER</span><h2>Order summary</h2><div className="payment-summary-items">{items.map((item) => <div className="payment-summary-item" key={item.id}><img src={item.image} alt="" /><span><strong>{item.name}</strong><small>Qty {item.quantity}</small></span><b>{money(item.price * item.quantity)}</b></div>)}</div><div className="payment-summary-line"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div className="payment-summary-line"><span>Delivery</span><span>Complimentary</span></div><div className="payment-summary-total"><strong>Total due on delivery</strong><strong>{money(subtotal)}</strong></div><p>Payment is collected by the delivery partner. Your order is confirmed once you place it.</p></aside>
    </div>
  </main>;
}

export function OrderConfirmation({ order, onOrders, onShop }) {
  return <main className="order-confirmation"><div className="confirmation-card"><span className="confirmation-check">✓</span><div className="eyebrow">MADE WITH MOMENTUM</div><h1>Your order is <em>in motion.</em></h1><p>Thank you. We’ll send your order updates to your account.</p>{order && <div className="confirmation-receipt"><span>Order number<strong>{order.orderNumber}</strong></span><span>Amount due on delivery<strong>{money(order.total)}</strong></span><span>Payment<strong>Cash on delivery</strong></span></div>}<div className="confirmation-actions"><button className="button button-dark" onClick={onOrders}>View my orders <span>→</span></button><button className="text-link" onClick={onShop}>Continue shopping <span>→</span></button></div></div></main>;
}
