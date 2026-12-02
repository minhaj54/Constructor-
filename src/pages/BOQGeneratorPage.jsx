import { useMemo, useState } from 'react';
import { Plus, Printer, ShoppingCart } from 'lucide-react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const initialItems = [
  { category: 'Cement', quantity: 50 },
  { category: 'Steel & TMT', quantity: 100 },
  { category: 'Sand & Aggregate', quantity: 1 },
  { category: 'Bricks & Blocks', quantity: 500 },
];
const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function BOQGeneratorPage({ products = [], onAdd }) {
  const [items, setItems] = useState(initialItems);
  const eligible = useMemo(() => products.filter((product) => product.active !== false && product.approved !== false && Number(product.price) > 0), [products]);
  const rows = items.map((item, index) => {
    const options = eligible.filter((product) => product.category === item.category);
    const product = options.find((option) => String(option.id) === String(item.productId)) || options[0];
    return { ...item, index, options, product, amount: product ? Number(product.price) * Math.max(0, Number(item.quantity) || 0) : 0 };
  });
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  function updateItem(index, changes) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
  }

  return (
    <ContractorToolLayout eyebrow="BOQ / MATERIAL SCHEDULE" title="BOQ Generator" description="Create an editable material schedule using available Constructor catalog products.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">EDITABLE BILL OF QUANTITIES</span><h2>Material line items</h2><p>Catalog amounts use listed unit rates and your quantities; delivery and tax are not included.</p></div><div className="contractor-action-row"><button className="planning-save-button" type="button" onClick={() => window.print()}><Printer size={15} /> Print BOQ</button><button className="planning-link" type="button" onClick={() => setItems((current) => [...current, { category: 'Cement', quantity: 1 }])}><Plus size={15} /> Add row</button></div></div>
        <div className="planning-table-wrap"><table className="planning-material-table contractor-data-table"><thead><tr><th>Category</th><th>Catalog product</th><th>Quantity</th><th>Rate</th><th>Line total</th><th>Action</th></tr></thead><tbody>
          {rows.map((row) => <tr key={row.index}>
            <td><select aria-label="BOQ material category" value={row.category} onChange={(event) => updateItem(row.index, { category: event.target.value, productId: '' })}>{['Cement', 'Steel & TMT', 'Paints', 'Plumbing', 'Electricals', 'Sand & Aggregate', 'Bricks & Blocks', 'Plywood & Hardware'].map((category) => <option key={category}>{category}</option>)}</select></td>
            <td>{row.options.length ? <select aria-label="BOQ product" value={row.product?.id || ''} onChange={(event) => updateItem(row.index, { productId: event.target.value })}>{row.options.map((product) => <option key={product.id} value={product.id}>{product.brand} · {product.title}</option>)}</select> : <span className="planning-muted">No catalog products listed for this category.</span>}</td>
            <td><input aria-label="Quantity" className="contractor-qty-input" type="number" min="0" value={row.quantity} onChange={(event) => updateItem(row.index, { quantity: event.target.value })} /></td>
            <td>{row.product ? `${money(row.product.price)} / ${row.product.unit}` : '—'}</td><td><strong>{row.product ? money(row.amount) : '—'}</strong></td>
            <td><button className="planning-add-button" disabled={!row.product || Number(row.quantity) <= 0} onClick={() => onAdd(row.product, Number(row.quantity))}><ShoppingCart size={14} /> Add</button></td>
          </tr>)}
        </tbody></table></div>
        <div className="planning-catalog-actions"><div><span>Catalog subtotal</span><strong>{money(total)}</strong><small>Based on current listed product prices.</small></div><button disabled={!rows.some((row) => row.product && Number(row.quantity) > 0)} onClick={() => rows.filter((row) => row.product && Number(row.quantity) > 0).forEach((row) => onAdd(row.product, Number(row.quantity)))}><ShoppingCart size={16} /> Add all line items to cart</button></div>
      </section>
    </ContractorToolLayout>
  );
}
