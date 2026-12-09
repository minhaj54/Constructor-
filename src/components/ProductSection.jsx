import { ArrowRight } from 'lucide-react';
import ProductCard from './ProductCard';

export default function ProductSection({
  title,
  kicker,
  subtitle,
  badge,
  products,
  b2b,
  onCalculate,
  onAdd,
  onBuyNow,
  onWishlistToggle,
  wishlistIds = [],
  viewAllLabel = 'See all',
  viewAllHref = '/category',
  variant = 'default',
  id,
  maxItems,
}) {
  const isTrending = variant === 'trending';
  const isBestseller = variant === 'bestseller';
  const isRecommended = variant === 'recommended';
  const isPremiumSection = isTrending || isBestseller;

  const displayProducts = maxItems ? products.slice(0, maxItems) : products;

  return (
    <section className={`product-section page-width marketplace-products${isTrending ? ' trending-deals-section' : ''}${isBestseller ? ' bestsellers-section' : ''}${isRecommended ? ' recommended-products-section' : ''}`} id={id}>
      <div className={`section-heading${isTrending ? ' trending-deals-heading' : ''}${isBestseller ? ' bestsellers-heading' : ''}`}>
        {isPremiumSection
          ? <div>
            <div className="trending-title-line">
              <h2>{title}</h2>
              {badge && <span className="trending-section-badge">{badge}</span>}
            </div>
            <p className="trending-deals-subtitle">{subtitle || kicker}</p>
          </div>
          : <div><span className="section-kicker">{kicker}</span><h2>{title}</h2></div>}
        <a className={isPremiumSection ? 'trending-view-all' : 'text-button'} href={viewAllHref}>
          {viewAllLabel} <ArrowRight size={16} />
        </a>
      </div>
      <div className={`product-row${isTrending ? ' trending-deals-grid' : ''}${isBestseller ? ' bestsellers-grid' : ''}${isRecommended ? ' recommended-products-grid' : ''}`}>
        {displayProducts.length
          ? displayProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              b2b={b2b}
              onCalculate={onCalculate}
              onAdd={onAdd}
              onBuyNow={onBuyNow}
              variant={variant}
              isWishlisted={wishlistIds.includes(product.id)}
              onWishlistToggle={onWishlistToggle}
            />
          ))
          : <p className="empty-state">No materials match that search yet.</p>}
      </div>
    </section>
  );
}
