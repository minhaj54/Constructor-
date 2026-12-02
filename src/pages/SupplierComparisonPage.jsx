import { useMemo, useState } from 'react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function SupplierComparisonPage({ products = [] }) {
  const categories = [...new Set(products.filter((product) => product.active !== false && product.approved !== false).map((product) => product.category).filter(Boolean))].sort();
  const [category, setCategory] = useState(categories[0] || '');
  const [sort, setSort] = useState('price-asc');
  const rows = useMemo(() => products.filter((product) => product.category === category && product.active !== false && product.approved !== false && Number(product.price) > 0)
    .sort((a, b) => sort === 'price-desc' ? b.price - a.price : a.price - b.price), [products, category, sort]);

  return (
    <ContractorToolLayout eyebrow="CATALOG PRICE REVIEW" title="Supplier Comparison" description="Compare listed Constructor product prices and brands. These are catalog listings, not supplier bids.">
      <section className="planning-section contractor-workspace">
        <div className="planning-disclaimer"><strong>Supplier data not connected</strong><span>The current app provides product and listed prices, but no supplier identities, location-specific availability, delivery charges, or live bids. This page compares catalog listings only.</span></div>
        <div className="contractor-compare-controls"><label>Product category<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label><span>{rows.length} listed products</span></div>
        {rows.length ? <div className="planning-table-wrap"><table className="planning-material-table contractor-data-table"><thead><tr><th>Brand / listing</th><th>Product</th><th>Unit rate</th><th>MRP</th><th>Listed tier</th><th>Stock label</th></tr></thead><tbody>{rows.map((product) => <tr key={product.id}><td><strong>{product.brand}</strong></td><td>{product.title}</td><td><strong>{money(product.price)} / {product.unit}</strong></td><td>{product.mrp ? money(product.mrp) : 'Not listed'}</td><td>{product.bulk || 'Not listed'}</td><td>{product.stock || 'Not listed'}</td></tr>)}</tbody></table></div> : <p className="planning-muted">No active catalog listings are available in this category.</p>}
      </section>
    </ContractorToolLayout>
  );
}
