import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';

function formatPrice(value) {
  return Number.isFinite(value) && value > 0 ? `₹${value.toLocaleString('en-IN')}` : 'Price unavailable';
}

export default function CartPage({ cart, onAdd, onRemove, onClear, onCheckout, onRetryAvailability }) {
  const hasInvalidPrices = cart.some((item) => {
    const price = Number(item.discountPrice ?? item.price);
    return !Number.isFinite(price) || price <= 0;
  });
  const subtotal = hasInvalidPrices ? NaN : cart.reduce((sum, item) => {
    const unitPrice = Number(item.discountPrice ?? item.price);
    return sum + unitPrice * Number(item.quantity || 0);
  }, 0);
  const itemCount = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const hasUnavailableItems = cart.some((item) => item.availabilityStatus === 'unavailable'
    || item.active === false
    || item.approved === false
    || Number(item.availableQuantity) < Math.max(1, Number(item.minimumOrderQuantity) || 1)
    || Number(item.availableQuantity) < Number(item.quantity));
  const hasUnverifiedItems = cart.some((item) => item.availabilityStatus === 'unverified');
  const canCheckout = cart.length > 0 && !hasUnavailableItems && !hasUnverifiedItems && !hasInvalidPrices;

  return <main className="page-width inner-page cart-page">
    <div className="breadcrumb"><a href="/">Home</a><ArrowRight size={13} /><span>Your cart</span></div>
    <div className="inner-heading cart-heading">
      <div>
        <span className="section-kicker">Ready when you are</span>
        <h1>Your site cart<span className="lime-text">.</span></h1>
      </div>
      <p>{cart.length
        ? <><strong>{itemCount} {itemCount === 1 ? 'item' : 'items'}</strong> across {cart.length} {cart.length === 1 ? 'product' : 'products'}</>
        : 'Your next delivery starts here.'}</p>
    </div>

    {cart.length ? <div className="cart-layout">
      <section className="cart-items" aria-label="Cart items">
        <div className="cart-items-heading">
          <h2>Items in your cart</h2>
          <span>{cart.length} {cart.length === 1 ? 'product' : 'products'}</span>
        </div>
        {cart.map((item) => {
          const unitPrice = Number(item.discountPrice ?? item.price);
          const quantity = Number(item.quantity || 0);
          const minimumQuantity = Math.max(1, Number(item.minimumOrderQuantity) || 1);
          const availableQuantity = item.availableQuantity == null || item.availableQuantity === ''
            ? null
            : Number(item.availableQuantity);
          const unavailable = item.availabilityStatus === 'unavailable'
            || item.active === false
            || item.approved === false
            || availableQuantity != null && (!Number.isFinite(availableQuantity)
              || availableQuantity < minimumQuantity);
          const overStock = availableQuantity != null && quantity > availableQuantity;
          const lineTotal = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice * quantity : NaN;

          return <article className={`cart-item${unavailable ? ' is-unavailable' : ''}`} key={item.id}>
            <div className={`cart-thumb ${item.tone || ''}`}>
              {item.image && <img src={item.image} alt="" />}
            </div>
            <div className="cart-item-copy">
              <span className="product-brand">{item.brand || item.category || 'Construction material'}</span>
              <h3>{item.title || item.name}</h3>
              <span className="cart-unit-price">{formatPrice(unitPrice)}{item.unit ? ` / ${item.unit}` : ''}</span>
              {item.minimumOrderQuantity > 1 && <small>Minimum order: {minimumQuantity} {item.unit || 'units'}</small>}
              {unavailable && <small className="cart-availability-warning">Unavailable or inactive — remove this item to continue.</small>}
              {item.availabilityStatus === 'unverified' && <small className="cart-availability-warning">Availability could not be refreshed. Retry before checkout.</small>}
              {!unavailable && overStock && <small className="cart-availability-warning">Only {availableQuantity} {item.unit || 'units'} available. Reduce the quantity to continue.</small>}
            </div>
            <div className="cart-quantity">
              <span>Quantity</span>
              <div className="quantity-control">
                <button type="button" aria-label={`Decrease ${item.title || item.name} quantity`} disabled={quantity <= minimumQuantity} onClick={() => onRemove(item.id)}><Minus size={14} /></button>
                <b>{quantity}</b>
                <button type="button" aria-label={`Increase ${item.title || item.name} quantity`} disabled={unavailable || availableQuantity != null && quantity >= availableQuantity} onClick={() => onAdd(item, 1)}><Plus size={14} /></button>
              </div>
            </div>
            <div className="cart-line-total">
              <span>Line total</span>
              <strong>{formatPrice(lineTotal)}</strong>
            </div>
            <button type="button" className="delete-button" onClick={() => onClear(item.id)} aria-label={`Remove ${item.title || item.name} from cart`}><Trash2 size={17} /><span>Remove</span></button>
          </article>;
        })}
      </section>

      <aside className="cart-summary">
        <span className="section-kicker">Order summary</span>
        <h2>Order summary</h2>
        <div><span>Products</span><strong>{cart.length}</strong></div>
        <div><span>Total quantity</span><strong>{itemCount} {itemCount === 1 ? 'item' : 'items'}</strong></div>
        <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
        <div><span>Delivery</span><strong>Confirmed at checkout</strong></div>
        <div className="summary-total"><span>Items subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
        {(hasUnavailableItems || hasUnverifiedItems || hasInvalidPrices) && <p className="cart-summary-warning" role="status">
          {hasUnavailableItems
            ? 'Remove unavailable products or adjust quantities to available stock before continuing.'
            : hasUnverifiedItems
              ? 'Product availability could not be verified. Retry the inventory check before checkout.'
              : 'A product price is unavailable. Checkout cannot continue until the cart is updated.'}
        </p>}
        {hasUnverifiedItems && <button type="button" className="cart-retry-button" onClick={onRetryAvailability}>Retry inventory check</button>}
        <button type="button" className="primary-button full-button" onClick={onCheckout} disabled={!canCheckout}>Proceed to checkout <ArrowRight size={16} /></button>
        <small>Delivery and applicable charges will be provided at checkout.</small>
      </aside>
    </div> : <div className="empty-cart">
      <ShoppingCart size={34} />
      <h2>Your cart is waiting.</h2>
      <p>Add cement, steel, paints, or tools to get your site moving.</p>
      <a className="primary-button" href="/category">Browse materials <ArrowRight size={16} /></a>
    </div>}
  </main>;
}
