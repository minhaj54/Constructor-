import { useMemo, useState } from 'react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const types = {
  Cement: { label: 'Area-based cement allowance', unit: 'bags', factor: 0.4, rateUnit: 'bag', category: 'Cement' },
  Steel: { label: 'Area-based steel allowance', unit: 'kg', factor: 4, rateUnit: 'piece', category: 'Steel & TMT' },
  Tiles: { label: 'Tile area incl. wastage', unit: 'sq. ft.', factor: 1.1, rateUnit: null, category: '' },
  Paint: { label: 'Paint volume (wall area / coverage / coats)', unit: 'litres', factor: 0, rateUnit: 'bucket', category: 'Paints' },
  Bricks: { label: 'Wall bricks allowance', unit: 'pieces', factor: 5, rateUnit: 'piece', category: 'Bricks & Blocks' },
};
const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function MaterialCalculatorPage({ products = [], onAdd }) {
  const [material, setMaterial] = useState('Cement');
  const [area, setArea] = useState(1000);
  const [wastage, setWastage] = useState(5);
  const [wallArea, setWallArea] = useState(2500);
  const [coverage, setCoverage] = useState(110);
  const [coats, setCoats] = useState(2);
  const [steelKgPerPiece, setSteelKgPerPiece] = useState(12);
  const [brickProduct, setBrickProduct] = useState('');
  const config = types[material];
  const catalogProducts = useMemo(() => products.filter((product) => product.category === config.category && product.active !== false && product.approved !== false && Number(product.price) > 0), [products, config.category]);
  const selectedProduct = catalogProducts.find((product) => String(product.id) === String(brickProduct))
    || catalogProducts.find((product) => product.unit === config.rateUnit && (material !== 'Paint' || /\b\d+(?:\.\d+)?\s*l\b/i.test(product.title)));
  const capacity = material === 'Paint' && selectedProduct ? Number(selectedProduct.title.match(/(\d+(?:\.\d+)?)\s*l\b/i)?.[1] || 0)
    : material === 'Steel' && selectedProduct?.unit === 'piece' ? Math.max(1, Number(steelKgPerPiece) || 1) : 1;
  const baseQuantity = material === 'Paint' ? (Number(coverage) > 0 ? Number(wallArea) * Number(coats) / Number(coverage) : 0)
    : material === 'Tiles' ? Number(area)
      : material === 'Bricks' ? Number(wallArea) * config.factor
        : Number(area) * config.factor;
  const quantity = Math.ceil(Math.max(0, baseQuantity * (1 + Number(wastage || 0) / 100)) - 1e-9);
  const orderQuantity = selectedProduct ? Math.ceil(quantity / Math.max(1, capacity)) : 0;
  const total = selectedProduct && orderQuantity ? selectedProduct.price * orderQuantity : null;

  return (
    <ContractorToolLayout eyebrow="MATERIAL QUANTITIES" title="Material Calculator" description="Estimate a selected material quantity and price it only when a compatible catalog unit is available.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">QUANTITY INPUTS</span><h2>Configure your calculation</h2><p>Editable coefficients are general planning assumptions, not a project-specific bill of quantities.</p></div></div>
        <div className="planning-form-grid contractor-calculator-form">
          <label>Material<select value={material} onChange={(event) => { setMaterial(event.target.value); setBrickProduct(''); }}>{Object.keys(types).map((type) => <option key={type}>{type}</option>)}</select></label>
          {material !== 'Paint' && material !== 'Bricks' && <label>Floor area (sq. ft.)<input type="number" min="0" value={area} onChange={(event) => setArea(event.target.value)} /></label>}
          {(material === 'Paint' || material === 'Bricks') && <label>{material === 'Paint' ? 'Wall area (sq. ft.)' : 'Wall area (sq. ft.)'}<input type="number" min="0" value={wallArea} onChange={(event) => setWallArea(event.target.value)} /></label>}
          {material === 'Paint' && <><label>Coverage per litre per coat (sq. ft.)<input type="number" min="1" value={coverage} onChange={(event) => setCoverage(event.target.value)} /></label><label>Number of coats<input type="number" min="1" value={coats} onChange={(event) => setCoats(event.target.value)} /></label></>}
          {material === 'Steel' && <label>Assumed kg per listed steel piece<input type="number" min="1" value={steelKgPerPiece} onChange={(event) => setSteelKgPerPiece(event.target.value)} /></label>}
          <label>Wastage allowance (%)<input type="number" min="0" value={wastage} onChange={(event) => setWastage(event.target.value)} /></label>
          {catalogProducts.length > 0 && <label>Catalog product<select value={selectedProduct?.id || ''} onChange={(event) => setBrickProduct(event.target.value)}>{catalogProducts.map((product) => <option key={product.id} value={product.id}>{product.brand} · {product.title} · {money(product.price)}/{product.unit}</option>)}</select></label>}
        </div>
        <div className="contractor-calc-result"><div><span>{config.label}</span><strong>{quantity.toLocaleString('en-IN')} {config.unit}</strong><small>{Math.max(0, quantity - Math.ceil(baseQuantity))} {config.unit} allowance added for wastage</small></div><div><span>Catalog price estimate</span><strong>{total === null ? 'Not available' : money(total)}</strong><small>{selectedProduct ? `${orderQuantity.toLocaleString('en-IN')} × ${money(selectedProduct.price)} / ${selectedProduct.unit}` : 'No compatible product/unit in current catalog.'}</small></div>{selectedProduct && <button className="planning-add-button" disabled={!orderQuantity} onClick={() => onAdd(selectedProduct, orderQuantity)}>Add to cart</button>}</div>
      </section>
    </ContractorToolLayout>
  );
}
