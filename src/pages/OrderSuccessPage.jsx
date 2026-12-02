import { ArrowRight, BadgeCheck, PackageCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';

export default function OrderSuccessPage() {
  const { state } = useLocation();
  const order = state?.confirmedOrder;
  const isConfirmed = Boolean(
    order
    && typeof order.orderNumber === 'string'
    && order.orderNumber.trim()
    && order.status === 'confirmed',
  );

  if (!isConfirmed) {
    return (
      <main className="page-width inner-page purchase-page">
        <div className="purchase-feedback" role="alert">
          <PackageCheck size={30} />
          <h1>No confirmed order</h1>
          <p>This page only displays an order number and payment status returned by the backend after confirmation. No order has been confirmed.</p>
          <a className="primary-button" href="/category">Browse materials <ArrowRight size={16} /></a>
        </div>
      </main>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const address = order.deliveryAddress;
  return (
    <main className="page-width inner-page purchase-page">
      <section className="order-success-card">
        <div className="order-success-icon"><BadgeCheck size={30} /></div>
        <span className="section-kicker">Order confirmed</span>
        <h1>Thank you<span className="lime-text">.</span></h1>
        <p>Your order has been confirmed by the server.</p>
        <div className="order-success-number"><span>Order number</span><strong>{order.orderNumber}</strong></div>
        <div className="order-success-number"><span>Order status</span><strong>{order.status}</strong></div>
        {order.paymentStatus && <div className="order-success-number"><span>Payment status</span><strong>{order.paymentStatus}</strong></div>}
        {items.length > 0 && <section className="order-success-section"><h2>Items</h2>{items.map((item, index) => <div className="order-success-item" key={`${item.productId || item.id || 'item'}-${index}`}><span>{item.productName || item.title} × {item.quantity}</span>{item.totalPrice != null && <strong>₹{Number(item.totalPrice).toLocaleString('en-IN')}</strong>}</div>)}</section>}
        {address && <section className="order-success-section"><h2>Delivery information</h2><p>{[address.fullName, address.houseNumber, address.streetAddress, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(', ')}</p></section>}
      </section>
    </main>
  );
}
