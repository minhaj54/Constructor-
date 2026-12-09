import { ArrowRight, BadgeCheck, Calculator, Heart, Minus, PackageSearch, Plus, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';

function getAvailableQuantity(product) {
  const rawQuantity = product.availableQuantity ?? product.stock;
  if (rawQuantity != null && rawQuantity !== '') {
    const quantity = Number(rawQuantity);
    if (Number.isFinite(quantity)) return Math.max(0, quantity);
    const match = String(rawQuantity).match(/(\d+(?:\.\d+)?)\s*(?:available|left|in stock)/i);
    if (match) return Math.max(0, Number(match[1]));
  }
  return null;
}

function hasOutOfStockStatus(product) {
  return /out of stock|unavailable|sold out/i.test(String(product.stock || ''));
}

export default function ProductCard({ product, b2b, onCalculate, onAdd, onBuyNow, variant = 'default', isWishlisted = false, onWishlistToggle, imageFallback }) {
  const isCategoryCard = variant === 'category';
  const minimumOrderQuantity = Math.max(1, Number(product.minimumOrderQuantity) || 1);
  const [quantity, setQuantity] = useState(minimumOrderQuantity);
  const availableQuantity = getAvailableQuantity(product);
  const hasAvailableQuantity = availableQuantity != null;
  const isOutOfStock = hasOutOfStockStatus(product)
    || hasAvailableQuantity && availableQuantity < minimumOrderQuantity;
  const attributes = product.attributes && typeof product.attributes === 'object' && !Array.isArray(product.attributes)
    ? Object.entries(product.attributes).filter(([, value]) => ['string', 'number'].includes(typeof value) && String(value).trim())
    : [];
  const specifications = attributes.slice(0, 3);
  const displayPrice = Number(product.discountPrice ?? product.price);
  const listedPrice = Number(product.price);
  const originalPrice = Number(isCategoryCard ? product.mrp : product.price);
  const hasExplicitMrp = isCategoryCard
    && Number.isFinite(originalPrice)
    && originalPrice > displayPrice
    && originalPrice > 0;
  const hasDatabaseDiscount = isCategoryCard
    && Number.isFinite(listedPrice)
    && listedPrice > displayPrice
    && displayPrice > 0;
  const discountReferencePrice = hasExplicitMrp
    ? originalPrice
    : hasDatabaseDiscount ? listedPrice : originalPrice;
  const hasDiscount = isCategoryCard
    ? Number.isFinite(discountReferencePrice) && discountReferencePrice > displayPrice && displayPrice > 0
    : Number(product.mrp) > Number(displayPrice);
  const hasValidDisplayPrice = (product.discountPrice ?? product.price) != null
    && Number.isFinite(displayPrice)
    && displayPrice > 0;
  const reviewCount = Number(product.reviewCount);
  const hasReviewCount = Number.isFinite(reviewCount) && reviewCount >= 0;
  const hasRating = Number.isFinite(Number(product.rating)) && Number(product.rating) > 0;
  const isTrendingCard = variant === 'trending';
  const isRecommendedCard = variant === 'recommended';
  const isPremiumCard = isTrendingCard || variant === 'bestseller';
  const hasProductImage = isPremiumCard || isRecommendedCard || isCategoryCard;
  const hasDetailedReviews = isPremiumCard || isRecommendedCard;

  useEffect(() => {
    setQuantity((current) => {
      const minimumQuantity = Math.max(minimumOrderQuantity, current);
      return hasAvailableQuantity && availableQuantity >= minimumOrderQuantity
        ? Math.min(minimumQuantity, availableQuantity)
        : minimumQuantity;
    });
  }, [product.id, minimumOrderQuantity, hasAvailableQuantity, availableQuantity]);

  const stockLabel = hasAvailableQuantity
    ? availableQuantity <= 0 ? 'Out of stock' : product.stock || `${availableQuantity.toLocaleString('en-IN')} available`
    : product.stock || 'Stock status unavailable';

  return <article className={`product-card${isPremiumCard ? ' trending-product-card' : ''}${variant === 'bestseller' ? ' bestseller-product-card' : ''}${isRecommendedCard ? ' recommended-product-card' : ''}${isCategoryCard ? ' category-product-card' : ''}`}>
    <div className="product-media">
      <a href={product.href || `/product/${product.id}`} className={`product-image ${product.tone || ''}${isCategoryCard ? ' category-product-image' : ''}`} style={{ backgroundImage: `url(${product.image || imageFallback || ''})` }}>
        {hasProductImage && (product.image || imageFallback) && <img src={product.image || imageFallback} alt={product.title || product.name || 'Product image'} loading={isRecommendedCard ? 'eager' : 'lazy'} onError={(event) => {
          if (imageFallback && event.currentTarget.src !== new URL(imageFallback, window.location.href).href) {
            event.currentTarget.src = imageFallback;
          } else {
            event.currentTarget.hidden = true;
            if (isCategoryCard && event.currentTarget.nextSibling) event.currentTarget.nextSibling.hidden = false;
          }
        }} />}
        {isCategoryCard && !product.image && <span className="category-image-placeholder"><PackageSearch size={30} /><small>Image not provided</small></span>}
        {isCategoryCard && product.image && <span className="category-image-placeholder" hidden><PackageSearch size={30} /><small>Image unavailable</small></span>}
        {hasDiscount && <span className="discount-badge">{isCategoryCard ? `${Math.round((1 - displayPrice / discountReferencePrice) * 100)}% off` : product.saving}</span>}
        {!isCategoryCard && product.badge && <span className="quality-badge"><BadgeCheck size={13} /> {product.badge}</span>}
      </a>
      {onWishlistToggle && <button
          className={`heart-button${isWishlisted ? ' is-wishlisted' : ''}`}
          type="button"
          aria-label={`${isWishlisted ? 'Remove from' : 'Add to'} wishlist: ${product.title}`}
          aria-pressed={isWishlisted}
          onClick={() => onWishlistToggle(product)}
        >
          <Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>}
    </div>
    <div className="product-info">
      {product.brand && <span className="product-brand">{product.brand}</span>}
      <h3>{product.title}</h3>
      {isCategoryCard && (product.shortDescription || product.description) && <p className="category-product-description">{product.shortDescription || product.description}</p>}
      {isCategoryCard && specifications.length > 0 && <div className="category-specifications" aria-label="Product specifications">
        {specifications.map(([name, value]) => <span key={name}>{name}: {value}</span>)}
      </div>}
      {!isCategoryCard && <div className="product-rating" aria-label={hasRating ? `${product.rating} out of 5 stars` : 'No rating data'}>
        <Star size={13} fill={isRecommendedCard ? (hasRating ? 'currentColor' : 'none') : (hasRating || !isTrendingCard ? 'currentColor' : 'none')} />
        {hasRating ? product.rating : isTrendingCard || isRecommendedCard ? 'Not rated' : product.badge}
        {hasDetailedReviews && <span className="review-count">{hasReviewCount ? `${reviewCount.toLocaleString('en-IN')} reviews` : 'Reviews unavailable'}</span>}
      </div>}
      {isCategoryCard && <span className="category-price-caption">{hasValidDisplayPrice ? hasDiscount ? 'Selling price' : 'Price' : 'Price unavailable'}</span>}
      <div className="price-line">
        {hasValidDisplayPrice
          ? <strong>₹{Number(displayPrice).toLocaleString('en-IN')}</strong>
          : <strong>{isCategoryCard ? 'Price unavailable' : '₹0'}</strong>}
        {hasDiscount && (!isCategoryCard || hasExplicitMrp) && <span className="category-mrp">MRP <del>₹{originalPrice.toLocaleString('en-IN')}</del></span>}
        {product.unit && <span>/{product.unit}</span>}
      </div>
      {!isCategoryCard && <div className="bulk-line"><span>Bulk rate</span><strong>{b2b ? `₹${Math.round(product.price * 0.89)} / ${product.unit}` : product.bulk}</strong></div>}
      <div className="product-meta"><span className={isOutOfStock ? 'is-out-of-stock' : ''}><span className="stock-dot" /> {stockLabel}</span>{!isCategoryCard && <span><Truck size={13} /> {isPremiumCard ? '60 Minutes Delivery' : '60 mins'}</span>}</div>
      {isCategoryCard && product.sku && <small className="product-sku">SKU {product.sku}</small>}
      {isCategoryCard && product.minimumOrderQuantity != null && <small className="product-min-order">Minimum order: {minimumOrderQuantity}{product.unit ? ` ${product.unit}` : ''}</small>}
      {!isCategoryCard && minimumOrderQuantity > 1 && <small className="product-min-order">MOQ: {minimumOrderQuantity}{product.unit ? ` ${product.unit}` : ''}</small>}
      {variant === 'bestseller' && (
        <div className="bestseller-benefits">
          <span>Pay on Delivery</span>
          <span>Free delivery eligibility at checkout</span>
        </div>
      )}
      {isCategoryCard && <div className="category-quantity-row">
        <span>Quantity</span>
        <div className="category-quantity-control">
          <button type="button" aria-label={`Decrease ${product.title} quantity`} disabled={quantity <= minimumOrderQuantity} onClick={() => setQuantity((current) => Math.max(minimumOrderQuantity, current - 1))}><Minus size={13} /></button>
          <input
            type="number"
            min={minimumOrderQuantity}
            max={hasAvailableQuantity && availableQuantity >= minimumOrderQuantity ? availableQuantity : undefined}
            value={quantity}
            aria-label={`${product.title} quantity`}
            onChange={(event) => {
              const nextQuantity = Number(event.target.value);
              if (!Number.isInteger(nextQuantity) || nextQuantity < minimumOrderQuantity) return;
              if (hasAvailableQuantity && availableQuantity < minimumOrderQuantity) return;
              setQuantity(hasAvailableQuantity ? Math.min(nextQuantity, availableQuantity) : nextQuantity);
            }}
          />
          <button type="button" aria-label={`Increase ${product.title} quantity`} disabled={isOutOfStock || hasAvailableQuantity && quantity >= availableQuantity} onClick={() => setQuantity((current) => hasAvailableQuantity ? Math.min(current + 1, availableQuantity) : current + 1)}><Plus size={13} /></button>
        </div>
      </div>}
<div className="card-actions">
  {isCategoryCard && onCalculate && <button className="calculate-button" onClick={() => onCalculate(product)}><Calculator size={15} /> Calculate</button>}
  <button className="add-button" disabled={isOutOfStock || !onAdd || isCategoryCard && !hasValidDisplayPrice} onClick={() => onAdd?.(product, isCategoryCard ? quantity : 1)}><Plus size={17} /> {isPremiumCard || isCategoryCard ? 'Add to Cart' : 'Add'}</button>
  {isCategoryCard && <button className="category-buy-now" disabled={isOutOfStock || !onBuyNow || !hasValidDisplayPrice} onClick={() => onBuyNow?.(product, quantity)}>Buy now</button>}
  {!isCategoryCard && onBuyNow && <button className="product-buy-now" disabled={isOutOfStock || !hasValidDisplayPrice} onClick={() => onBuyNow?.(product, 1)}>Buy now <ArrowRight size={15} /></button>}
</div>
    </div>
  </article>;
}
