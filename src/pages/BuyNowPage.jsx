import { ArrowRight, ArrowUpRight, MapPin, Minus, PackageCheck, Plus, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

function formatPrice(value) {
  return Number.isFinite(value) && value > 0 ? `₹${value.toLocaleString('en-IN')}` : 'Price unavailable';
}

export default function BuyNowPage({ products = [], loading = false, error = '' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const requestedProduct = location.state?.product;
  const productId = new URLSearchParams(location.search).get('product');
  const product = products.find((item) => String(item.id) === String(requestedProduct?.id || productId));
  const minimumQuantity = Math.max(1, Number(product?.minimumOrderQuantity) || 1);
  const availableQuantity = Number(product?.availableQuantity);
  const hasStockData = Number.isInteger(availableQuantity) && availableQuantity >= 0;
  const [quantity, setQuantity] = useState(() => {
    const requestedQuantity = Number(location.state?.quantity);
    return Number.isInteger(requestedQuantity) && requestedQuantity >= minimumQuantity
      ? requestedQuantity
      : minimumQuantity;
  });
  const [pincode, setPincode] = useState('');
  const [pincodeMessage, setPincodeMessage] = useState('');
  const listedPrice = Number(product?.price);
  const salePrice = Number(product?.discountPrice);
  const hasDiscount = Number.isFinite(listedPrice) && Number.isFinite(salePrice)
    && listedPrice > salePrice && salePrice > 0;
  const unitPrice = hasDiscount ? salePrice : listedPrice;
  const canContinue = Boolean(product)
    && hasStockData
    && availableQuantity >= minimumQuantity
    && quantity <= availableQuantity
    && Number.isFinite(unitPrice)
    && unitPrice > 0;

  useEffect(() => {
    if (!product) return;
    setQuantity((current) => {
      const requestedQuantity = Math.max(minimumQuantity, current);
      return hasStockData && availableQuantity >= minimumQuantity
        ? Math.min(requestedQuantity, availableQuantity)
        : requestedQuantity;
    });
  }, [product?.id, minimumQuantity, hasStockData, availableQuantity]);

  function continueToCheckout() {
    if (!canContinue) return;
    navigate('/checkout', {
      state: {
        source: 'buy-now',
        items: [{ ...product, quantity }],
        pincode,
      },
    });
    window.scrollTo(0, 0);
  }

  function checkPincode(event) {
    event.preventDefault();
    setPincodeMessage(/^\d{6}$/.test(pincode)
      ? 'Pincode saved. Delivery availability and charges will be confirmed by checkout.'
      : 'Enter a valid 6-digit pincode.');
  }

  if (loading) {
    return <main className="page-width inner-page"><p role="status">Loading current product details…</p></main>;
  }

  if (error) {
    return <main className="page-width inner-page"><div className="purchase-feedback" role="alert"><h1>Product details unavailable</h1><p>{error}</p><a className="secondary-button" href="/category">Browse materials</a></div></main>;
  }

  if (!product) {
    return <main className="page-width inner-page"><div className="purchase-feedback"><h1>Product not available</h1><p>Choose an available product from the current catalog to start a purchase.</p><a className="secondary-button" href="/category">Browse materials</a></div></main>;
  }

  return (
    <main className="page-width inner-page purchase-page">
      <div className="breadcrumb"><a href="/">Home</a><ArrowRight size={13} /><span>Buy now</span></div>
      <div className="purchase-heading">
        <span className="section-kicker">Direct purchase</span>
        <h1>Buy now<span className="lime-text">.</span></h1>
        <p>Review the live listing and quantity before continuing to checkout.</p>
      </div>
      <div className="purchase-layout">
        <section className="purchase-product-panel">
          <div className="purchase-product-image">
            {product.image
              ? <img src={product.image} alt={product.title} />
              : <PackageCheck size={42} aria-label="Product image unavailable" />}
          </div>
          <div className="purchase-product-details">
            <span className="section-kicker">Selected product</span>
            {product.brand && <span className="product-brand">{product.brand}</span>}
            <h2>{product.title}</h2>
            <p>{product.description || product.category || 'Product information from the current catalog listing.'}</p>
            <div className="purchase-price">
              <strong>{formatPrice(unitPrice)}</strong>
              {hasDiscount && <><del>{formatPrice(listedPrice)}</del><span className="purchase-discount">{Math.round((1 - salePrice / listedPrice) * 100)}% off</span></>}
              {product.unit && <span>per {product.unit}</span>}
            </div>
            <div className={`purchase-stock${hasStockData && availableQuantity < 1 ? ' is-unavailable' : ''}`}>
              <span className="stock-dot" />
              {hasStockData
                ? availableQuantity > 0 ? `${availableQuantity.toLocaleString('en-IN')} available` : 'Out of stock'
                : 'Stock availability unavailable'}
            </div>
            <div className="purchase-quantity">
              <span>Quantity{product.unit ? ` (${product.unit})` : ''}</span>
              <div className="quantity-control">
                <button type="button" aria-label="Decrease quantity" disabled={quantity <= minimumQuantity} onClick={() => setQuantity((current) => Math.max(minimumQuantity, current - 1))}><Minus size={14} /></button>
                <b>{quantity}</b>
                <button type="button" aria-label="Increase quantity" disabled={!hasStockData || quantity >= availableQuantity} onClick={() => setQuantity((current) => Math.min(availableQuantity, current + 1))}><Plus size={14} /></button>
              </div>
            </div>
            {product.minimumOrderQuantity > 1 && <small className="purchase-note">Minimum order: {minimumQuantity}{product.unit ? ` ${product.unit}` : ''}</small>}
          </div>
        </section>

        <aside className="purchase-side">
          <section className="purchase-card">
            <span className="section-kicker">Delivery location</span>
            <form className="purchase-pincode-form" onSubmit={checkPincode}>
              <label htmlFor="buy-now-pincode"><MapPin size={16} /> Enter delivery pincode</label>
              <div><input id="buy-now-pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pincode} onChange={(event) => setPincode(event.target.value.replace(/\D/g, ''))} placeholder="6-digit pincode" /><button type="submit">Check</button></div>
            </form>
            {pincodeMessage && <p className="purchase-inline-message" role="status">{pincodeMessage}</p>}
          </section>
          <section className="purchase-card">
            <span className="section-kicker">Order item summary</span>
            <div className="purchase-summary-row"><span>{product.title} × {quantity}</span><strong>{formatPrice(Number.isFinite(unitPrice) ? unitPrice * quantity : NaN)}</strong></div>
            <div className="purchase-summary-row"><span>Delivery charges</span><strong>Confirmed at checkout</strong></div>
            <small>Final price, stock, delivery charges, and payment must be confirmed by the backend before an order is placed.</small>
            <button type="button" className="primary-button full-button purchase-continue" disabled={!canContinue} onClick={continueToCheckout}>Continue to checkout <ArrowUpRight size={16} /></button>
            {!canContinue && <p className="purchase-inline-message" role="status">A current price and sufficient stock are required to continue.</p>}
          </section>
          <div className="purchase-trust"><ShieldCheck size={16} /><span>Order details will be validated again by the server before confirmation.</span></div>
        </aside>
      </div>
    </main>
  );
}
