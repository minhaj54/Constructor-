import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgePercent } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';

const dealCategories = [
  { label: 'All Deals', value: 'all' },
  { label: 'Cement', value: 'cement' },
  { label: 'Steel & TMT', value: 'steel' },
  { label: 'Paint & Waterproofing', value: 'paint' },
  { label: 'Plumbing', value: 'plumbing' },
  { label: 'Electrical', value: 'electrical' },
];

const categoryAliases = {
  cement: ['cement'],
  steel: ['steel', 'steel & tmt', 'steel-tmt'],
  paint: ['paint', 'paints', 'waterproofing'],
  plumbing: ['plumbing'],
  electrical: ['electrical', 'electricals'],
};

function normalizeCategory(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (dealCategories.some((category) => category.value === normalized)) return normalized;
  return Object.entries(categoryAliases).find(([, aliases]) => aliases.includes(normalized))?.[0] || 'all';
}

function productCategory(product) {
  const category = String(product.category || '').toLowerCase();
  return Object.entries(categoryAliases).find(([, aliases]) => aliases.includes(category))?.[0] || 'all';
}

function getDiscountPercent(product) {
  const price = Number(product.price);
  const mrp = Number(product.mrp);
  return Number.isFinite(price) && Number.isFinite(mrp) && mrp > 0 && price < mrp
    ? ((mrp - price) / mrp) * 100
    : 0;
}

function getExpiry(product) {
  const value = product.offerExpiresAt || product.expiryDate;
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setHours(23, 59, 59, 999);
  }
  return date;
}

function hasStock(product) {
  if (product.stockQty !== undefined && product.stockQty !== null && product.stockQty !== '') {
    return Number(product.stockQty) > 0;
  }
  return !/\b(out of stock|no stock|sold out)\b/i.test(String(product.stock || ''));
}

function isActiveOffer(product, now) {
  const expiry = getExpiry(product);
  return product.active !== false
    && product.approved !== false
    && getDiscountPercent(product) > 0
    && (!expiry || expiry >= now);
}

function getPopularity(product) {
  return {
    orders: Number(product.orders ?? product.orderCount ?? product.salesCount) || 0,
    rating: Number(product.rating) || 0,
    reviews: Number(product.reviewCount) || 0,
  };
}

export default function DealsPage({ products, b2b, onCalculate, onAdd, onWishlistToggle, wishlistIds = [] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = normalizeCategory(searchParams.get('category'));
  const selectedBrand = searchParams.get('brand') || 'all';
  const discountThreshold = Number(searchParams.get('discount')) || 0;
  const minimumPrice = searchParams.get('minPrice') || '';
  const maximumPrice = searchParams.get('maxPrice') || '';
  const [priceRange, setPriceRange] = useState({ minimum: minimumPrice, maximum: maximumPrice });
  const availability = searchParams.get('availability') || 'all';
  const sort = searchParams.get('sort') || 'popularity';

  useEffect(() => {
    setPriceRange({ minimum: minimumPrice, maximum: maximumPrice });
  }, [maximumPrice, minimumPrice]);

  const deals = useMemo(() => {
    const now = new Date();
    const uniqueProducts = new Map();
    products.forEach((product) => {
      if (isActiveOffer(product, now) && !uniqueProducts.has(String(product.id))) {
        uniqueProducts.set(String(product.id), product);
      }
    });
    return [...uniqueProducts.values()];
  }, [products]);

  const brands = useMemo(
    () => [...new Set(deals.map((product) => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [deals],
  );
  const visibleDeals = useMemo(() => {
    const min = minimumPrice === '' ? null : Number(minimumPrice);
    const max = maximumPrice === '' ? null : Number(maximumPrice);
    const filtered = deals.filter((product) => {
      const discount = getDiscountPercent(product);
      const inStock = hasStock(product);
      return (selectedCategory === 'all' || productCategory(product) === selectedCategory)
        && (selectedBrand === 'all' || product.brand === selectedBrand)
        && discount >= discountThreshold
        && (min === null || Number(product.price) >= min)
        && (max === null || Number(product.price) <= max)
        && (availability === 'all' || (availability === 'in-stock' ? inStock : !inStock));
    });

    if (sort === 'discount') filtered.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    if (sort === 'price-low') filtered.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'price-high') filtered.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === 'popularity') filtered.sort((a, b) => {
      const first = getPopularity(a);
      const second = getPopularity(b);
      return second.orders - first.orders || second.rating - first.rating || second.reviews - first.reviews;
    });
    return filtered;
  }, [availability, deals, discountThreshold, maximumPrice, minimumPrice, selectedBrand, selectedCategory, sort]);

  function updateQuery(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || (key === 'sort' && value === 'popularity') || (key === 'discount' && value === '0')) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  }

  function applyPriceRange() {
    const next = new URLSearchParams(searchParams);
    if (priceRange.minimum) next.set('minPrice', priceRange.minimum);
    else next.delete('minPrice');
    if (priceRange.maximum) next.set('maxPrice', priceRange.maximum);
    else next.delete('maxPrice');
    setSearchParams(next);
  }

  function clearFilters() {
    setPriceRange({ minimum: '', maximum: '' });
    setSearchParams(new URLSearchParams());
  }

  return <main className="deals-page page-width">
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><span>Promotional Deals</span>
    </nav>
    <header className="deals-page-heading">
      <div>
        <span className="section-kicker">Offers by project need</span>
        <h1>Construction Material Deals &amp; Offers</h1>
        <p>Discover the best available deals on construction materials.</p>
      </div>
      <a className="deals-back-link" href="/#top">Back to home <ArrowRight size={15} /></a>
    </header>

    <nav className="deals-category-nav" aria-label="Deal categories">
      {dealCategories.map((category) => <a
        key={category.value}
        href={category.value === 'all' ? '/deals' : `/deals?category=${category.value}`}
        className={selectedCategory === category.value ? 'is-active' : ''}
        aria-current={selectedCategory === category.value ? 'page' : undefined}
      >{category.label}</a>)}
    </nav>

    <section className="deals-catalog" aria-label="Active promotional offers">
      <div className="deals-toolbar">
        <div className="deals-count"><BadgePercent size={17} /> {visibleDeals.length} active {visibleDeals.length === 1 ? 'offer' : 'offers'}</div>
        <div className="deals-controls">
          <label>
            <span>Category</span>
            <select value={selectedCategory} onChange={(event) => updateQuery('category', event.target.value)}>
              {dealCategories.map((category) => <option value={category.value} key={category.value}>{category.label}</option>)}
            </select>
          </label>
          <label>
            <span>Brand</span>
            <select value={selectedBrand} onChange={(event) => updateQuery('brand', event.target.value)}>
              <option value="all">All brands</option>
              {brands.map((brand) => <option value={brand} key={brand}>{brand}</option>)}
            </select>
          </label>
          <label>
            <span>Discount</span>
            <select value={discountThreshold} onChange={(event) => updateQuery('discount', event.target.value)}>
              <option value="0">Any discount</option>
              <option value="10">10% and above</option>
              <option value="15">15% and above</option>
              <option value="20">20% and above</option>
            </select>
          </label>
          <label>
            <span>Availability</span>
            <select value={availability} onChange={(event) => updateQuery('availability', event.target.value)}>
              <option value="all">All availability</option>
              <option value="in-stock">In stock</option>
              <option value="out-of-stock">Out of stock</option>
            </select>
          </label>
          <label>
            <span>Sort by</span>
            <select value={sort} onChange={(event) => updateQuery('sort', event.target.value)}>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="discount">Highest Discount</option>
              <option value="popularity">Popularity</option>
            </select>
          </label>
          <fieldset className="deals-price-range">
            <legend>Price range</legend>
            <label>
              <span className="visually-hidden">Minimum price</span>
              <input type="number" min="0" inputMode="numeric" placeholder="Min ₹" value={priceRange.minimum} onChange={(event) => setPriceRange((current) => ({ ...current, minimum: event.target.value }))} />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span className="visually-hidden">Maximum price</span>
              <input type="number" min="0" inputMode="numeric" placeholder="Max ₹" value={priceRange.maximum} onChange={(event) => setPriceRange((current) => ({ ...current, maximum: event.target.value }))} />
            </label>
            <button type="button" className="deals-price-apply" onClick={applyPriceRange}>Apply</button>
          </fieldset>
        </div>
      </div>

      {visibleDeals.length
        ? <div className="deals-product-grid">{visibleDeals.map((product) => {
          const expiry = getExpiry(product);
          const cardProduct = { ...product, saving: `${Math.round(getDiscountPercent(product))}% off` };
          return <article className="deals-product-item" key={product.id}>
            {expiry && <p className="deal-expiry">Offer ends {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(expiry)}</p>}
            <ProductCard
              product={cardProduct}
              b2b={false}
              onCalculate={onCalculate}
              onAdd={onAdd}
              variant="trending"
              isWishlisted={wishlistIds.includes(product.id)}
              onWishlistToggle={onWishlistToggle}
            />
          </article>;
        })}</div>
        : <div className="deals-empty-state">
          <BadgePercent size={24} />
          <h2>No active offers found</h2>
          <p>There are no current offers matching these filters. Try changing your selection.</p>
          <button type="button" onClick={clearFilters}>Clear filters</button>
        </div>}
    </section>
  </main>;
}
