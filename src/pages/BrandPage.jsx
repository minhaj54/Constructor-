import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { brands } from './MarketplaceHomePage';

function normalizeBrand(value) {
  return String(value || '').trim().toUpperCase();
}

export default function BrandPage({ products, b2b, onCalculate, onAdd, onWishlistToggle, wishlistIds = [] }) {
  const { brandSlug } = useParams();
  const brand = brands.find((item) => item.slug === brandSlug);
  const [category, setCategory] = useState('all');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');
  const [sort, setSort] = useState('featured');

  const brandProducts = useMemo(() => {
    if (!brand) return [];
    const aliases = new Set(brand.aliases.map(normalizeBrand));
    const uniqueProducts = new Map();
    products.forEach((product) => {
      if (aliases.has(normalizeBrand(product.brand)) && !uniqueProducts.has(String(product.id))) {
        uniqueProducts.set(String(product.id), product);
      }
    });
    return [...uniqueProducts.values()];
  }, [brand, products]);

  const categories = useMemo(
    () => [...new Set(brandProducts.map((product) => product.category).filter(Boolean))].sort(),
    [brandProducts],
  );
  const visibleProducts = useMemo(() => {
    const min = minimumPrice === '' ? null : Number(minimumPrice);
    const max = maximumPrice === '' ? null : Number(maximumPrice);
    const filtered = brandProducts.filter((product) => (
      (category === 'all' || product.category === category)
      && (min === null || product.price >= min)
      && (max === null || product.price <= max)
    ));

    if (sort === 'price-low') filtered.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') filtered.sort((a, b) => b.price - a.price);
    if (sort === 'name') filtered.sort((a, b) => a.title.localeCompare(b.title));
    return filtered;
  }, [brandProducts, category, maximumPrice, minimumPrice, sort]);

  if (!brand) {
    return <main className="brand-page page-width brand-not-found">
      <span className="section-kicker">Brand directory</span>
      <h1>Brand not found</h1>
      <p>We couldn't find that brand. Please choose a brand from our directory.</p>
      <a className="brand-back-link" href="/#popular-brands">Browse popular brands <ArrowRight size={15} /></a>
    </main>;
  }

  return <main className="brand-page page-width">
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><a href="/#popular-brands">Brands</a><span aria-hidden="true">/</span><span>{brand.name}</span>
    </nav>
    <header className="brand-page-header">
      <div className="brand-page-logo"><img src={brand.logo} alt={`${brand.name} logo`} /></div>
      <div className="brand-page-copy">
        <span className="section-kicker">Official brand collection</span>
        <h1>{brand.name}</h1>
        <p>{brand.description}</p>
      </div>
    </header>

    <section className="brand-catalog" aria-label={`${brand.name} products`}>
      <div className="brand-catalog-heading">
        <div><h2>{brand.name} products</h2><p>{brandProducts.length} products available</p></div>
      </div>
      {brandProducts.length > 0 && <div className="brand-filters">
        <label>
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((item) => <option value={item} key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Min price</span>
          <input type="number" min="0" inputMode="numeric" placeholder="₹0" value={minimumPrice} onChange={(event) => setMinimumPrice(event.target.value)} />
        </label>
        <label>
          <span>Max price</span>
          <input type="number" min="0" inputMode="numeric" placeholder="No limit" value={maximumPrice} onChange={(event) => setMaximumPrice(event.target.value)} />
        </label>
        <label>
          <span>Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="featured">Featured</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>}
      {visibleProducts.length > 0
        ? <div className="brand-product-grid">{visibleProducts.map((product) => <ProductCard
          key={product.id}
          product={product}
          b2b={b2b}
          onCalculate={onCalculate}
          onAdd={onAdd}
          isWishlisted={wishlistIds.includes(product.id)}
          onWishlistToggle={onWishlistToggle}
        />)}</div>
        : <div className="brand-empty-state">
          <Search size={22} />
          <h3>{brandProducts.length ? 'No products match these filters' : 'Products coming soon'}</h3>
          <p>{brandProducts.length ? 'Try adjusting the category or price range.' : `There are no ${brand.name} products in the current catalog yet.`}</p>
          {brandProducts.length > 0 && <button type="button" onClick={() => { setCategory('all'); setMinimumPrice(''); setMaximumPrice(''); }}>Clear filters</button>}
        </div>}
    </section>
  </main>;
}
