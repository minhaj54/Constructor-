import { ArrowRight, MapPin, ShieldAlert } from 'lucide-react';
import { useLocation } from 'react-router-dom';

function formatPrice(value) {
  return Number.isFinite(value) && value > 0 ? `₹${value.toLocaleString('en-IN')}` : 'Price unavailable';
}

export default function CheckoutPage({ cart = [] }) {
  const location = useLocation();
  const items = location.state?.source === 'buy-now' && Array.isArray(location.state.items)
    ? location.state.items
    : cart;
  const subtotal = items.reduce((total, item) => {
    const price = Number(item.discountPrice ?? item.price);
    return Number.isFinite(price) && price > 0 ? total + price * Number(item.quantity || 0) : total;
  }, 0);
  const hasInvalidItem = !items.length || items.some((item) => (
    !/^db-\d+$/.test(String(item.id))
    || !Number.isInteger(Number(item.quantity))
    || Number(item.quantity) < 1
  ));

  return (
    <main className="page-width inner-page purchase-page">
      <div className="breadcrumb"><a href="/">Home</a><ArrowRight size={13} /><a href="/cart">Cart</a><ArrowRight size={13} /><span>Checkout</span></div>
      <div className="purchase-heading">
        <span className="section-kicker">Secure checkout</span>
        <h1>Checkout<span className="lime-text">.</span></h1>
        <p>Review your items, delivery, and payment before placing an order.</p>
      </div>
      <div className="checkout-layout">
        <div className="checkout-sections">
          <section className="checkout-card">
            <div className="checkout-section-title"><span>1</span><div><h2>Delivery address</h2><p>Select or manage a saved delivery address.</p></div></div>
            <div className="checkout-blocked"><MapPin size={18} /><div><strong>Customer address service unavailable</strong><p>The current API has no customer address list or add/edit endpoint. No address has been selected.</p></div></div>
          </section>
          <section className="checkout-card">
            <div className="checkout-section-title"><span>2</span><div><h2>Payment method</h2><p>Only payment methods supported by the server can be offered.</p></div></div>
            <div className="checkout-blocked"><ShieldAlert size={18} /><div><strong>Payment integration not available</strong><p>No payment provider, payment verification endpoint, or confirmed cash-on-delivery method is configured in this repository.</p></div></div>
          </section>
          <section className="checkout-card">
            <div className="checkout-section-title"><span>3</span><div><h2>Order items</h2><p>{items.length} {items.length === 1 ? 'item' : 'items'} from your {location.state?.source === 'buy-now' ? 'direct purchase' : 'cart'}.</p></div></div>
            {items.length
              ? <div className="checkout-items">{items.map((item) => {
                const price = Number(item.discountPrice ?? item.price);
                const lineTotal = Number.isFinite(price) && price > 0 ? price * Number(item.quantity || 0) : NaN;
                return <article className="checkout-item" key={item.id}>
                  <div className="checkout-item-image">{item.image && <img src={item.image} alt="" />}</div>
                  <div><strong>{item.title || item.name}</strong><span>Quantity: {item.quantity}{item.unit ? ` ${item.unit}` : ''}</span></div>
                  <b>{formatPrice(lineTotal)}</b>
                </article>;
              })}</div>
              : <p className="checkout-empty">Your cart is empty. Add an item before checking out.</p>}
          </section>
        </div>
        <aside className="checkout-summary">
          <span className="section-kicker">Order summary</span>
          <h2>Final total</h2>
          <div><span>Items subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
          <div><span>Delivery charges</span><strong>Unavailable</strong></div>
          <div><span>Payment</span><strong>Unavailable</strong></div>
          <div className="checkout-total"><span>Total</span><strong>Unavailable</strong></div>
          <button type="button" className="primary-button full-button" disabled>Place order</button>
          <p className="checkout-blocked-message" role="status">
            {hasInvalidItem
              ? 'Checkout is unavailable because the cart does not contain only current database products with valid quantities.'
              : 'Order placement is disabled. The backend currently has no customer checkout, delivery-charge, or payment/order API. No order or payment has been created.'}
          </p>
          <a className="checkout-back-link" href="/cart">Return to cart</a>
        </aside>
      </div>
    </main>
  );
}
