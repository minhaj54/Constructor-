import { useMemo, useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function ContractorQuotationPage({ products = [] }) {
  const [customer, setCustomer] = useState({ name: '', project: '', location: '' });
  const [items, setItems] = useState([{ productId: '', quantity: 1 }]);
  const choices = useMemo(() => products.filter((product) => product.active !== false && product.approved !== false && Number(product.price) > 0), [products]);
  const lines = items.map((item) => {
    const product = choices.find((choice) => String(choice.id) === String(item.productId));
    const quantity = Math.max(0, Number(item.quantity) || 0);
    return { ...item, product, quantity, total: product ? quantity * product.price : 0 };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);

  function updateLine(index, changes) {
    setItems((current) => current.map((item, lineIndex) => lineIndex === index ? { ...item, ...changes } : item));
  }

  return (
    <ContractorToolLayout eyebrow="DOCUMENT WORKSPACE" title="Contractor Quotation" description="Assemble a printable material quotation from current Constructor catalog listings.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">DRAFT MATERIAL QUOTATION</span><h2>Customer and project details</h2><p>Draft is generated in this browser; no supplier quote or tax invoice is created.</p></div><button className="planning-save-button" type="button" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button></div>
        <div className="planning-form-grid contractor-calculator-form">
          <label>Customer / contractor name<input value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} placeholder="Enter customer name" /></label>
          <label>Project name<input value={customer.project} onChange={(event) => setCustomer({ ...customer, project: event.target.value })} placeholder="Project or site name" /></label>
          <label>Site location<input value={customer.location} onChange={(event) => setCustomer({ ...customer, location: event.target.value })} placeholder="City / site address" /></label>
        </div>
        <div className="contractor-quote-heading"><h3>Catalog material lines</h3><button className="planning-link" type="button" onClick={() => setItems((current) => [...current, { productId: '', quantity: 1 }])}><Plus size={14} /> Add product</button></div>
        <div className="planning-table-wrap"><table className="planning-material-table contractor-data-table"><thead><tr><th>Product</th><th>Unit rate</th><th>Quantity</th><th>Amount</th><th><span className="sr-only">Remove</span></th></tr></thead><tbody>{lines.map((line, index) => <tr key={index}><td><select value={line.productId} aria-label="Quotation product" onChange={(event) => updateLine(index, { productId: event.target.value })}><option value="">Select catalog product</option>{choices.map((product) => <option key={product.id} value={product.id}>{product.brand} · {product.title}</option>)}</select></td><td>{line.product ? `${money(line.product.price)} / ${line.product.unit}` : '—'}</td><td><input className="contractor-qty-input" type="number" min="0" value={line.quantity} aria-label="Quotation quantity" onChange={(event) => updateLine(index, { quantity: event.target.value })} /></td><td><strong>{line.product ? money(line.total) : '—'}</strong></td><td><button className="contractor-remove-row" type="button" aria-label="Remove quotation line" onClick={() => setItems((current) => current.filter((_, lineIndex) => lineIndex !== index))}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>
        <div className="planning-catalog-actions"><div><span>Catalog subtotal · {customer.name || 'Customer not named'}</span><strong>{money(subtotal)}</strong><small>Catalog rates shown as of this page view; no price hold, tax or delivery terms included.</small></div><button type="button" onClick={() => window.print()}><Printer size={15} /> Print quotation</button></div>
      </section>
    </ContractorToolLayout>
  );
}
