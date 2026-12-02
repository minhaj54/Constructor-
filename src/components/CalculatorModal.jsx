import { ArrowRight, X } from 'lucide-react';
import { useState } from 'react';

export default function CalculatorModal({ product, onClose, onAdd }) {
  const [area, setArea] = useState(1000);
  const quantity = Math.ceil(area / (product.tone === 'cement' ? 250 : product.tone === 'paint' ? 110 : 80));
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="calculator-modal" onMouseDown={(event) => event.stopPropagation()}><button className="close-button" onClick={onClose}><X size={18} /></button><span className="section-kicker">Material calculator</span><h2>How much do you need?</h2><p>Get a quick estimate for <strong>{product.title}</strong>.</p><label>Built-up area <div className="number-input"><input type="number" min="1" value={area} onChange={(event) => setArea(Number(event.target.value))} /><span>sq. ft.</span></div></label><div className="estimate"><span>Estimated quantity</span><strong>{quantity} {product.unit}s</strong></div><button className="primary-button full-button" onClick={() => { onAdd(product, quantity); onClose(); }}>Add {quantity} to cart <ArrowRight size={16} /></button></div></div>;
}
