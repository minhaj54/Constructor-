import { ArrowLeft, ArrowRight, BadgeCheck, Calculator, Heart, Minus, PackageSearch, Plus, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';

function getAvailableQuantity(product) {
  const rawQuantity = product.availableQuantity ?? (typeof product.stock === 'number' ? product.stock : null);
  if (rawQuantity != null && rawQuantity !== '' && Number.isFinite(Number(rawQuantity))) {
    return Math.max(0, Number(rawQuantity));
  }
  const match = String(product.stock || '').match(/(\d+(?:\.\d+)?)\s*(?:available|left|in stock)/i);
  return match ? Math.max(0, Number(match[1])) : null;
}

export default function ProductPage({ products, id, b2b, onCalculate, onAdd, onBuyNow, onWishlistToggle, wishlistIds = [] }) {
  const product = products.find((item) => String(item.id) === String(id));
  const minimumQuantity = Math.max(1, Math.ceil(Number(product?.minimumOrderQuantity) || 1));
  const availableQuantity = product ? getAvailableQuantity(product) : null;
  const [quantity, setQuantity] = useState(minimumQuantity);

  useEffect(() => {
    setQuantity((current) => Math.min(Math.max(minimumQuantity, current), availableQuantity ?? Number.POSITIVE_INFINITY));
  }, [id, minimumQuantity, availableQuantity]);

  if (!product) {
    return <main className="page-width inner-page product-detail-page"><div className="category-feedback"><PackageSearch size={24} /><h1>Product not found</h1><p>This product is no longer available in the current catalog.</p><a className="primary-button" href="/category">Browse categories</a></div></main>;
  }

  const price = Number(product.discountPrice ?? product.price);
  const originalPrice = Number(product.mrp ?? product.price);
  const isUnavailable = product.active === false
    || product.approved === false
    || /out of stock|unavailable|sold out/i.test(String(product.stock || ''))
    || availableQuantity != null && availableQuantity < minimumQuantity;
  const quantityLimit = availableQuantity == null ? Number.POSITIVE_INFINITY : availableQuantity;
  const validPrice = Number.isFinite(price) && price > 0;

  const relatedProducts = products
    .filter((item) => String(item.id) !== String(id) && (item.tone === product.tone || item.category === product.category))
    .slice(0, 8);

  return <main className="page-width inner-page product-detail-page">
    <div className="breadcrumb"><a href="/">Home</a><ArrowRight size={13} /><a href="/category">Materials</a><ArrowRight size={13} /><span>{product.brand || product.category || 'Product'}</span></div>
    <div className="detail-layout">
      <div className={`detail-image ${product.tone || ''}`} style={{ backgroundImage: product.image ? `url(${product.image})` : undefined }}>
        {product.image && <img src={product.image} alt={product.title} />}
        {product.saving && <span className="discount-badge">{product.saving}</span>}
      </div>
      <div className="detail-copy">
        {product.brand && <span className="product-brand">{product.brand}</span>}
        <h1>{product.title}</h1>
        <p className="detail-description">{product.description || 'Product information is limited to the details provided in the approved database listing.'}</p>
        <div className="detail-price"><strong>{validPrice ? `₹${price.toLocaleString('en-IN')}` : 'Price unavailable'}</strong>{originalPrice > price && <del>₹{originalPrice.toLocaleString('en-IN')}</del>}<span>/{product.unit}</span></div>
        <div className="detail-trust"><span><BadgeCheck size={16} /> Approved listing</span><span><Truck size={16} /> {product.stock || 'Availability not reported'}</span>{minimumQuantity > 1 && <span>Minimum order: {minimumQuantity} {product.unit || 'units'}</span>}</div>
        {product.bulk && <div className="detail-bulk"><span>Bulk pricing</span><strong>{product.bulk}</strong><small>Rate provided by the product listing.</small></div>}
        <div className="product-detail-quantity">
          <span>Quantity</span>
          <div className="quantity-control">
            <button type="button" aria-label="Decrease quantity" disabled={quantity <= minimumQuantity} onClick={() => setQuantity((current) => Math.max(minimumQuantity, current - 1))}><Minus size={14} /></button>
            <b>{quantity}</b>
            <button type="button" aria-label="Increase quantity" disabled={isUnavailable || quantity >= quantityLimit} onClick={() => setQuantity((current) => Math.min(current + 1, quantityLimit))}><Plus size={14} /></button>
          </div>
        </div>
        <div className="detail-actions">
          <button className="primary-button" disabled={isUnavailable || !validPrice} onClick={() => onAdd(product, quantity)}><Plus size={17} /> Add to cart</button>
          {/^db-\d+$/.test(String(product.id)) && <button className="primary-button product-buy-now" disabled={isUnavailable || !validPrice} onClick={() => onBuyNow?.(product, quantity)}>Buy now <ArrowRight size={15} /></button>}
          <button className="calculate-button" onClick={() => onCalculate(product)}><Calculator size={16} /> Calculate quantity</button>
          <button className="heart-button" aria-label="Save product" onClick={() => onWishlistToggle?.(product)}><Heart size={18} fill={wishlistIds.includes(product.id) ? 'currentColor' : 'none'} /></button>
        </div>
      </div>
    </div>
    {product.specifications?.length > 0 && <section className="product-specifications">
      <div className="product-specifications-head"><h2>Specifications</h2><p>Provided by the seller for this listing.</p></div>
      <table className="product-spec-table"><thead><tr><th>Specification</th><th>Value</th></tr></thead><tbody>
        {product.specifications.map((specification) => <tr key={specification.key}><th scope="row">{specification.label || specification.key}</th><td>{specification.value}{specification.unit ? ` ${specification.unit}` : ''}</td></tr>)}
      </tbody></table>
    </section>}
    {relatedProducts.length > 0 && <section className="related-products-section">
      <div className="related-products-heading"><div><span className="section-kicker">More like this</span><h2>Related Products</h2></div><a href="/category" className="text-button">View All <ArrowRight size={15} /></a></div>
      <div className="related-products-grid">
        {relatedProducts.map((related) => <ProductCard key={related.id} product={related} b2b={b2b} onCalculate={onCalculate} onAdd={onAdd} onWishlistToggle={onWishlistToggle} wishlistIds={wishlistIds} variant="category" />)}
      </div>
    </section>}
  </main>;
}