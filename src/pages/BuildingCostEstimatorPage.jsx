import { useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, Calculator, Check, ClipboardList, MapPin, Plus, Save, ShoppingCart, Upload, Wallet } from 'lucide-react';

const INITIAL_PROJECT = {
  plotLength: 30,
  plotWidth: 40,
  builtUpArea: 1800,
  floors: 2,
  propertyType: 'Residential',
  projectType: 'New construction',
  bedrooms: 3,
  bathrooms: 2,
  city: '',
  pincode: '',
  quality: 'Standard',
  budget: 2000000,
  customBudget: '',
  roomLength: 12,
  roomWidth: 10,
  wallHeight: 10,
  doors: 1,
  windows: 2,
};

const QUALITY_OPTIONS = ['Basic', 'Standard', 'Premium', 'Luxury'];
const BUDGET_OPTIONS = [1000000, 1500000, 2000000, 2500000, 3000000];
const DEFAULT_ASSUMPTIONS = {
  basicRatePerSqFt: 1500,
  standardRatePerSqFt: 1950,
  premiumRatePerSqFt: 2600,
  luxuryRatePerSqFt: 3450,
  commercialFactor: 1.15,
  renovationFactor: 0.72,
  materialShare: 55,
  labourShare: 25,
  otherShare: 12,
  contingencyShare: 8,
  generalWastagePercent: 5,
  cementBagsPerSqFt: 0.4,
  steelKgPerSqFt: 4,
  sandCftPerSqFt: 1.8,
  aggregateCftPerSqFt: 1.35,
  bricksPerWallSqFt: 5,
  tileWastePercent: 10,
  paintCoverageSqFtPerLitre: 110,
  coatsOfPaint: 2,
  cftPerTruckLoad: 100,
  kgPerSteelPiece: 12,
};

const MATERIAL_DEFINITIONS = [
  { key: 'cement', label: 'Cement', category: 'Cement', unit: 'bags', quantityUnit: 'bag', route: '/category/cement' },
  { key: 'steel', label: 'TMT steel', category: 'Steel & TMT', unit: 'kg', quantityUnit: 'piece', route: '/category/steel-tmt' },
  { key: 'sand', label: 'Sand', category: 'Sand & Aggregate', unit: 'CFT', quantityUnit: 'load', route: '/category/sand-aggregate' },
  { key: 'aggregate', label: 'Aggregate', category: 'Sand & Aggregate', unit: 'CFT', quantityUnit: 'load', route: '/category/sand-aggregate' },
  { key: 'bricks', label: 'Bricks / blocks', category: 'Bricks & Blocks', unit: 'pieces', quantityUnit: 'piece', route: '/category/bricks-blocks' },
  { key: 'tiles', label: 'Floor tiles', category: '', unit: 'sq. ft.', route: '/category' },
  { key: 'paint', label: 'Paint', category: 'Paints', unit: 'litres', quantityUnit: 'bucket', route: '/category/paints' },
  { key: 'electrical', label: 'Electrical points', category: 'Electricals', unit: 'points', route: '/category/electricals' },
  { key: 'plumbing', label: 'Plumbing points', category: 'Plumbing', unit: 'points', route: '/category/plumbing' },
  { key: 'doors', label: 'Doors & windows', category: 'Plywood & Hardware', unit: 'units', route: '/category/plywood-hardware' },
];

const formatCurrency = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const positive = (value) => Math.max(0, Number(value) || 0);
const ceilQuantity = (value) => Math.ceil(Math.max(0, value) - 1e-9);

function getProductCategory(product) {
  if (product.category) return product.category;
  const tone = String(product.tone || '').toLowerCase();
  if (tone.includes('cement') || tone.includes('lime')) return 'Cement';
  if (tone.includes('steel') || tone.includes('orange')) return 'Steel & TMT';
  if (tone.includes('paint')) return 'Paints';
  if (tone.includes('pipe')) return 'Plumbing';
  return '';
}

function getProductCapacity(product, unit) {
  if (unit === 'bucket') {
    const match = product.title.match(/(\d+(?:\.\d+)?)\s*l(?:itre|iter)?\b/i);
    return match ? Number(match[1]) : 0;
  }
  if (unit === 'load') return /truck\s+load/i.test(product.title) ? 1 : 0;
  return product.unit === unit ? 1 : 0;
}

function getBulkOffer(product) {
  const match = String(product.bulk || '').match(/₹\s*([\d,]+)\s*\/.*?\bat\s*([\d,]+)\+/i);
  if (!match) return null;
  return { price: Number(match[1].replace(/,/g, '')), minimum: Number(match[2].replace(/,/g, '')) };
}

function getEstimatedMaterials(project, assumptions, wallArea) {
  const area = positive(project.builtUpArea);
  const usableWallArea = Math.max(0, wallArea);
  const paintLitres = assumptions.paintCoverageSqFtPerLitre > 0
    ? usableWallArea * assumptions.coatsOfPaint / assumptions.paintCoverageSqFtPerLitre
    : 0;
  const withWastage = (baseQuantity, wastagePercent, integer = true) => {
    const round = (value) => integer ? ceilQuantity(value) : Math.ceil(value * 10 - 1e-9) / 10;
    const base = round(baseQuantity);
    const total = round(baseQuantity * (1 + wastagePercent / 100));
    return { baseQuantity: base, quantity: total, wastageQuantity: Math.max(0, total - base), wastagePercent };
  };
  return {
    cement: withWastage(area * assumptions.cementBagsPerSqFt, assumptions.generalWastagePercent),
    steel: withWastage(area * assumptions.steelKgPerSqFt, assumptions.generalWastagePercent),
    sand: withWastage(area * assumptions.sandCftPerSqFt, assumptions.generalWastagePercent),
    aggregate: withWastage(area * assumptions.aggregateCftPerSqFt, assumptions.generalWastagePercent),
    bricks: withWastage(usableWallArea * assumptions.bricksPerWallSqFt, assumptions.generalWastagePercent),
    tiles: withWastage(area, assumptions.tileWastePercent),
    paint: withWastage(paintLitres, assumptions.generalWastagePercent),
    electrical: withWastage(area / 100, 0),
    plumbing: withWastage(positive(project.bathrooms) * 4 + 3, 0),
    doors: withWastage(positive(project.doors) + positive(project.windows), 0),
  };
}

export default function BuildingCostEstimatorPage({ products = [], b2b, onAdd }) {
  const [project, setProject] = useState(INITIAL_PROJECT);
  const [assumptions, setAssumptions] = useState(DEFAULT_ASSUMPTIONS);
  const [fileName, setFileName] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [selectedProducts, setSelectedProducts] = useState({});
  const [addedMessage, setAddedMessage] = useState('');

  const eligibleProducts = useMemo(() => {
    const seen = new Set();
    return products.filter((product) => {
      const id = String(product.id);
      if (seen.has(id) || product.active === false || product.approved === false || !(Number(product.price) > 0)) return false;
      seen.add(id);
      return true;
    });
  }, [products]);

  const plotArea = positive(project.plotLength) * positive(project.plotWidth);
  const floorCount = Math.max(1, Number(project.floors) || 1);
  const totalArea = positive(project.builtUpArea);
  const qualityRate = assumptions[`${project.quality.toLowerCase()}RatePerSqFt`];
  const effectiveRate = qualityRate * (project.propertyType === 'Commercial' ? assumptions.commercialFactor : 1)
    * (project.projectType === 'Renovation' ? assumptions.renovationFactor : 1);
  const estimatedTotal = totalArea * effectiveRate;
  const shareTotal = assumptions.materialShare + assumptions.labourShare + assumptions.otherShare + assumptions.contingencyShare;
  const materialShare = shareTotal > 0 ? assumptions.materialShare * 100 / shareTotal : 25;
  const labourShare = shareTotal > 0 ? assumptions.labourShare * 100 / shareTotal : 25;
  const otherShare = shareTotal > 0 ? assumptions.otherShare * 100 / shareTotal : 25;
  const contingencyShare = shareTotal > 0 ? assumptions.contingencyShare * 100 / shareTotal : 25;
  const materialCost = estimatedTotal * materialShare / 100;
  const labourCost = estimatedTotal * labourShare / 100;
  const otherExpenses = estimatedTotal * otherShare / 100;
  const contingency = estimatedTotal * contingencyShare / 100;
  const floorsEstimate = estimatedTotal / floorCount;
  const foundationAllowance = estimatedTotal * 0.12;
  const roomEstimates = [
    { name: 'Bedrooms', count: positive(project.bedrooms), area: positive(project.bedrooms) * 140 },
    { name: 'Bathrooms', count: positive(project.bathrooms), area: positive(project.bathrooms) * 45 },
    { name: 'Living & kitchen', count: 1, area: Math.max(0, totalArea - positive(project.bedrooms) * 140 - positive(project.bathrooms) * 45) },
  ].filter((room) => room.count > 0);
  const customBudget = positive(project.customBudget);
  const activeBudget = customBudget || positive(project.budget);
  const roomArea = positive(project.roomLength) * positive(project.roomWidth);
  const roomWallArea = 2 * (positive(project.roomLength) + positive(project.roomWidth)) * positive(project.wallHeight);
  const totalWallArea = Math.max(0, (totalArea / floorCount) * 3.2);
  const roofArea = Math.ceil(totalArea / floorCount);
  const rccSlabVolume = Math.round((roofArea * 0.5 / 12) * 100) / 100;
  const materialQuantities = getEstimatedMaterials(project, assumptions, totalWallArea);

  const materialRows = MATERIAL_DEFINITIONS.map((definition) => {
    const catalogProducts = eligibleProducts.filter((product) => {
      if (!definition.category || getProductCategory(product) !== definition.category) return false;
      if (definition.key === 'sand') return /sand/i.test(product.title);
      if (definition.key === 'aggregate') return /aggregate|stone/i.test(product.title);
      return true;
    });
    const requestedId = selectedProducts[definition.key];
    const selectedProduct = catalogProducts.find((product) => String(product.id) === String(requestedId))
      || catalogProducts.find((product) => getProductCapacity(product, definition.quantityUnit) > 0)
      || null;
    const bulkOffer = selectedProduct ? getBulkOffer(selectedProduct) : null;
    const quantityEstimate = materialQuantities[definition.key] || { quantity: 0, baseQuantity: 0, wastageQuantity: 0, wastagePercent: 0 };
    const quantity = quantityEstimate.quantity;
    let orderQuantity = 0;
    let conversionLabel = '';
    let unitPrice = 0;

    if (selectedProduct && definition.quantityUnit && definition.key === 'steel' && selectedProduct.unit === 'piece') {
      orderQuantity = ceilQuantity(quantity / Math.max(1, assumptions.kgPerSteelPiece));
      conversionLabel = `${quantity.toLocaleString('en-IN')} kg ÷ ${assumptions.kgPerSteelPiece} kg/piece`;
      unitPrice = Number(selectedProduct.price);
    } else if (selectedProduct && definition.quantityUnit === 'load' && selectedProduct.unit === 'load') {
      orderQuantity = ceilQuantity(quantity / Math.max(1, assumptions.cftPerTruckLoad));
      conversionLabel = `${quantity.toLocaleString('en-IN')} CFT ÷ ${assumptions.cftPerTruckLoad} CFT/load`;
      unitPrice = Number(selectedProduct.price);
    } else if (selectedProduct && definition.quantityUnit === 'bucket') {
      const capacity = getProductCapacity(selectedProduct, 'bucket');
      if (capacity > 0) {
        orderQuantity = ceilQuantity(quantity / capacity);
        conversionLabel = `${quantity.toLocaleString('en-IN')} L ÷ ${capacity} L/bucket`;
        unitPrice = Number(selectedProduct.price);
      }
    } else if (selectedProduct && selectedProduct.unit === definition.quantityUnit) {
      orderQuantity = quantity;
      unitPrice = Number(selectedProduct.price);
    }

    const bulkApplied = Boolean(b2b && bulkOffer && orderQuantity >= bulkOffer.minimum);
    if (bulkApplied) unitPrice = bulkOffer.price;
    const hasPriceBasis = Boolean(selectedProduct && orderQuantity > 0 && unitPrice > 0);
    return {
      ...definition,
      catalogProducts,
      selectedProduct,
      quantity,
      wastageQuantity: quantityEstimate.wastageQuantity,
      wastagePercent: quantityEstimate.wastagePercent,
      orderQuantity,
      conversionLabel,
      unitPrice,
      bulkOffer,
      bulkApplied,
      totalPrice: hasPriceBasis ? orderQuantity * unitPrice : null,
      hasPriceBasis,
    };
  });

  const pricedRows = materialRows.filter((row) => row.hasPriceBasis);
  const isProjectBudgetOver = estimatedTotal > activeBudget && activeBudget > 0;

  function updateProject(field, value) {
    setProject((current) => ({ ...current, [field]: value }));
  }

  function updateAssumption(field, value) {
    const next = Number(value);
    if (Number.isFinite(next) && next >= 0) {
      setAssumptions((current) => ({ ...current, [field]: next }));
    }
  }

  function addMaterial(row) {
    if (!row.hasPriceBasis || !row.selectedProduct) return;
    onAdd({ ...row.selectedProduct, price: row.unitPrice }, row.orderQuantity);
    setAddedMessage(`${row.orderQuantity.toLocaleString('en-IN')} ${row.selectedProduct.unit}(s) of ${row.selectedProduct.title} added to cart.`);
  }

  function addAllPricedMaterials() {
    if (!pricedRows.length) return;
    pricedRows.forEach((row) => onAdd({ ...row.selectedProduct, price: row.unitPrice }, row.orderQuantity));
    setAddedMessage(`${pricedRows.length} catalog-priced material line(s) added to cart.`);
  }

  function saveEstimate() {
    try {
      const key = 'constructor_saved_build_plans';
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      const entry = {
        id: `${Date.now()}`,
        savedAt: new Date().toISOString(),
        project: { ...project },
        assumptions: { ...assumptions },
        total: Math.round(estimatedTotal),
      };
      localStorage.setItem(key, JSON.stringify([entry, ...saved].slice(0, 20)));
      setSaveMessage('Estimate saved in this browser.');
    } catch (error) {
      console.error('Unable to save construction estimate', error);
      setSaveMessage('Could not save this estimate in the browser.');
    }
  }

  return (
    <main className="contractor-planning-page">
      <section className="planning-hero">
        <div className="planning-shell">
          <div className="planning-breadcrumb"><a href="/">Home</a><ArrowRight size={14} /><span>Contractor planning</span></div>
          <div className="planning-hero-content">
            <div>
              <span className="planning-eyebrow"><ClipboardList size={15} /> CONSTRUCTOR PROJECT PLANNER</span>
              <h1>Plan your build.<br /><span>Know your numbers.</span></h1>
              <p>Explore a preliminary construction budget, quantities and catalog materials in one place.</p>
            </div>
            <div className="planning-hero-note"><BadgeCheck size={18} /><div><strong>Transparent planning assumptions</strong><span>Early-stage estimates only. Not a structural design or contractor quotation.</span></div></div>
          </div>
        </div>
      </section>

      <div className="planning-shell planning-content">
        <div className="planning-disclaimer" role="note">
          <strong>Planning estimate, not a quote</strong>
          <span>Costs use editable baseline rates and the current Constructor catalog. They are not location-adjusted or live supplier prices; verify quantities, rates and structural decisions with local professionals.</span>
        </div>

        <section className="planning-layout" aria-label="Project estimator">
          <div className="planning-form-panel">
            <div className="planning-section-heading">
              <div><span className="planning-eyebrow">01 / PROJECT BRIEF</span><h2>Tell us about your build</h2></div>
              <button className="planning-save-button" type="button" onClick={saveEstimate}><Save size={16} /> Save estimate</button>
            </div>
            {saveMessage && <p className="planning-status" role="status">{saveMessage}</p>}

            <div className="planning-form-grid">
              <label>Plot length (ft)<input type="number" min="1" value={project.plotLength} onChange={(event) => updateProject('plotLength', event.target.value)} /></label>
              <label>Plot width (ft)<input type="number" min="1" value={project.plotWidth} onChange={(event) => updateProject('plotWidth', event.target.value)} /></label>
              <div className="planning-derived-field"><span>Total plot area</span><strong>{plotArea.toLocaleString('en-IN')} sq. ft.</strong></div>
              <label>Built-up area (sq. ft.)<input type="number" min="1" value={project.builtUpArea} onChange={(event) => updateProject('builtUpArea', event.target.value)} /></label>
              <label>Number of floors<select value={project.floors} onChange={(event) => updateProject('floors', event.target.value)}><option value="1">Ground (G)</option><option value="2">G + 1</option><option value="3">G + 2</option><option value="4">G + 3</option></select></label>
              <label>Building type<select value={project.propertyType} onChange={(event) => updateProject('propertyType', event.target.value)}><option>Residential</option><option>Commercial</option></select></label>
              <label>Project type<select value={project.projectType} onChange={(event) => updateProject('projectType', event.target.value)}><option>New construction</option><option>Renovation</option></select></label>
              <label>Construction quality<select value={project.quality} onChange={(event) => updateProject('quality', event.target.value)}>{QUALITY_OPTIONS.map((quality) => <option key={quality}>{quality}</option>)}</select></label>
              <label>Bedrooms<input type="number" min="0" value={project.bedrooms} onChange={(event) => updateProject('bedrooms', event.target.value)} /></label>
              <label>Bathrooms<input type="number" min="0" value={project.bathrooms} onChange={(event) => updateProject('bathrooms', event.target.value)} /></label>
              <label>City (optional)<input value={project.city} onChange={(event) => updateProject('city', event.target.value)} placeholder="e.g. Pune" /></label>
              <label>Pincode (optional)<input inputMode="numeric" maxLength="6" value={project.pincode} onChange={(event) => updateProject('pincode', event.target.value.replace(/\D/g, ''))} placeholder="6-digit pincode" /></label>
            </div>
            <div className="planning-budget-input">
              <div><span className="planning-eyebrow">YOUR TARGET BUDGET</span><strong>{formatCurrency(activeBudget)}</strong></div>
              <div className="planning-budget-chips">{BUDGET_OPTIONS.map((budget) => <button key={budget} className={!customBudget && Number(project.budget) === budget ? 'active' : ''} type="button" onClick={() => { updateProject('budget', budget); updateProject('customBudget', ''); }}>{formatCurrency(budget)}</button>)}</div>
              <label className="planning-custom-budget">Custom budget (₹)<input type="number" min="0" value={project.customBudget} onChange={(event) => updateProject('customBudget', event.target.value)} placeholder="Enter your budget" /></label>
            </div>
          </div>

          <aside className="planning-estimate-card">
            <span className="planning-eyebrow">PRELIMINARY PROJECT ESTIMATE</span>
            <h2>{formatCurrency(estimatedTotal)}</h2>
            <p>Approximate total for {totalArea.toLocaleString('en-IN')} sq. ft. · {project.quality} finish</p>
            <div className="planning-rate-line"><span>Estimated rate</span><strong>{formatCurrency(effectiveRate)} / sq. ft.</strong></div>
            <div className="planning-breakdown">
              <div><span><i className="planning-dot materials" />Materials</span><strong>{formatCurrency(materialCost)}</strong></div>
              <div><span><i className="planning-dot labour" />Labour</span><strong>{formatCurrency(labourCost)}</strong></div>
              <div><span><i className="planning-dot other" />Other expenses</span><strong>{formatCurrency(otherExpenses)}</strong></div>
              <div><span><i className="planning-dot contingency" />Contingency ({Math.round(contingencyShare)}%)</span><strong>{formatCurrency(contingency)}</strong></div>
            </div>
            <div className={`planning-budget-feedback ${isProjectBudgetOver ? 'over' : ''}`}>
              <Wallet size={17} />
              {isProjectBudgetOver
                ? <span>Estimate is {formatCurrency(estimatedTotal - activeBudget)} over your target budget.</span>
                : <span>Estimated project total is within your selected budget.</span>}
            </div>
            <small>Baseline rates vary by scope, site, specification and local labour costs.</small>
          </aside>
        </section>

        <section className="planning-section budget-options-section">
          <div className="planning-section-heading"><div><span className="planning-eyebrow">02 / BUILD TO YOUR BUDGET</span><h2>Compare quality options</h2></div><p>Indicative area supported by your target budget at each baseline rate.</p></div>
          <div className="planning-quality-grid">
            {['Basic', 'Standard', 'Premium'].map((quality) => {
              const rate = assumptions[`${quality.toLowerCase()}RatePerSqFt`] * (project.propertyType === 'Commercial' ? assumptions.commercialFactor : 1) * (project.projectType === 'Renovation' ? assumptions.renovationFactor : 1);
              const affordableArea = activeBudget > 0 ? Math.floor(activeBudget / rate) : 0;
              return <article className={`planning-quality-card ${project.quality === quality ? 'selected' : ''}`} key={quality}>
                <span>{quality}{project.quality === quality && <Check size={14} />}</span>
                <strong>{formatCurrency(rate)}<small> / sq. ft.</small></strong>
                <p>About {affordableArea.toLocaleString('en-IN')} sq. ft. at this budget</p>
                <button type="button" onClick={() => updateProject('quality', quality)}>Use {quality}</button>
              </article>;
            })}
          </div>
          <p className="planning-footnote">These comparisons use the selected project type and budget. They do not account for city-specific rates or land costs.</p>
        </section>

        <section className="planning-section room-estimate-section">
          <div className="planning-section-heading"><div><span className="planning-eyebrow">ROOM-WISE VIEW</span><h2>Indicative area allocation</h2></div><p>Room areas use editable project counts and illustrative typical sizes.</p></div>
          <div className="planning-room-grid">{roomEstimates.map((room) => <article key={room.name}><span>{room.count} {room.name.toLowerCase()}</span><strong>{room.area.toLocaleString('en-IN')} sq. ft.</strong><small>{formatCurrency(room.area * effectiveRate)} at the selected baseline rate</small></article>)}</div>
        </section>

        <section className="planning-section planner-tools-section">
          <div className="planning-section-heading"><div><span className="planning-eyebrow">03 / ADVANCED BUILDING PLANNER</span><h2>Room and floor planning tools</h2></div><span className="planning-section-tag"><Calculator size={15} /> Preliminary calculators</span></div>
          <div className="planning-tools-grid">
            <article className="planning-tool-card">
              <h3>Room dimensions & wall area</h3>
              <div className="planning-inline-fields">
                <label>Length (ft)<input type="number" min="1" value={project.roomLength} onChange={(event) => updateProject('roomLength', event.target.value)} /></label>
                <label>Width (ft)<input type="number" min="1" value={project.roomWidth} onChange={(event) => updateProject('roomWidth', event.target.value)} /></label>
                <label>Wall height (ft)<input type="number" min="1" value={project.wallHeight} onChange={(event) => updateProject('wallHeight', event.target.value)} /></label>
              </div>
              <div className="planning-tool-result"><span>Room floor area</span><strong>{roomArea.toLocaleString('en-IN')} sq. ft.</strong></div>
              <div className="planning-tool-result"><span>Gross wall area (before openings)</span><strong>{Math.round(roomWallArea).toLocaleString('en-IN')} sq. ft.</strong></div>
              <div className="planning-tool-result"><span>Approx. project paint area</span><strong>{Math.round(totalWallArea).toLocaleString('en-IN')} sq. ft.</strong></div>
            </article>
            <article className="planning-tool-card">
              <h3>Openings & floor estimate</h3>
              <div className="planning-inline-fields">
                <label>Doors<input type="number" min="0" value={project.doors} onChange={(event) => updateProject('doors', event.target.value)} /></label>
                <label>Windows<input type="number" min="0" value={project.windows} onChange={(event) => updateProject('windows', event.target.value)} /></label>
              </div>
              <div className="planning-tool-result"><span>Roof / slab plan area*</span><strong>{roofArea.toLocaleString('en-IN')} sq. ft.</strong></div>
              <div className="planning-tool-result"><span>Indicative slab concrete volume*</span><strong>{rccSlabVolume.toLocaleString('en-IN')} cu. ft.</strong></div>
              <div className="planning-tool-result"><span>Foundation planning allowance†</span><strong>{formatCurrency(foundationAllowance)}</strong></div>
              <div className="planning-tool-result"><span>Approx. cost per floor</span><strong>{formatCurrency(floorsEstimate)}</strong></div>
            </article>
            <article className="planning-tool-card planning-upload-card">
              <h3>Existing floor plan</h3>
              <p>Choose an image or PDF locally. The file is not uploaded or analyzed by this prototype.</p>
              <label className="planning-upload-control"><Upload size={17} /> Choose plan<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => setFileName(event.target.files?.[0]?.name || '')} /></label>
              {fileName && <span className="planning-file-name">{fileName}</span>}
            </article>
          </div>
          <p className="planning-footnote">*Equal floor area and a 6-inch illustrative slab thickness are used. †Foundation allowance is a planning-only share of the total estimate, not a foundation design. Do not use these preliminary quantities for structural design or construction without a qualified engineer.</p>
        </section>

        <section className="planning-section quantity-section">
          <div className="planning-section-heading"><div><span className="planning-eyebrow">04 / MATERIAL QUANTITY PLANNER</span><h2>Indicative material schedule</h2><p>Quantities update from built-up area and editable planning assumptions. {b2b ? 'Listed contractor tiers apply only when the catalog minimum quantity is met.' : 'Retail catalog rates are shown.'}</p></div><a className="planning-link" href="/category">Browse all materials <ArrowRight size={15} /></a></div>
          <details className="planning-assumptions">
            <summary>Review and adjust the estimation assumptions</summary>
            <p>Defaults are generic planning coefficients, not an engineer-approved bill of quantities. Cost-share entries are proportionally normalized to 100%; if all are zero, an equal split is shown.</p>
            <div className="planning-assumptions-grid">
              <label>Cement (bags / sq. ft.)<input type="number" min="0" step="0.01" value={assumptions.cementBagsPerSqFt} onChange={(event) => updateAssumption('cementBagsPerSqFt', event.target.value)} /></label>
              <label>Steel (kg / sq. ft.)<input type="number" min="0" step="0.1" value={assumptions.steelKgPerSqFt} onChange={(event) => updateAssumption('steelKgPerSqFt', event.target.value)} /></label>
              <label>Sand (CFT / sq. ft.)<input type="number" min="0" step="0.1" value={assumptions.sandCftPerSqFt} onChange={(event) => updateAssumption('sandCftPerSqFt', event.target.value)} /></label>
              <label>Aggregate (CFT / sq. ft.)<input type="number" min="0" step="0.1" value={assumptions.aggregateCftPerSqFt} onChange={(event) => updateAssumption('aggregateCftPerSqFt', event.target.value)} /></label>
              <label>Bricks / wall sq. ft.<input type="number" min="0" step="0.1" value={assumptions.bricksPerWallSqFt} onChange={(event) => updateAssumption('bricksPerWallSqFt', event.target.value)} /></label>
              <label>General material wastage (%)<input type="number" min="0" step="1" value={assumptions.generalWastagePercent} onChange={(event) => updateAssumption('generalWastagePercent', event.target.value)} /></label>
              <label>Tile wastage (%)<input type="number" min="0" step="1" value={assumptions.tileWastePercent} onChange={(event) => updateAssumption('tileWastePercent', event.target.value)} /></label>
              <label>Paint coverage (sq. ft. / L / coat)<input type="number" min="1" step="1" value={assumptions.paintCoverageSqFtPerLitre} onChange={(event) => updateAssumption('paintCoverageSqFtPerLitre', event.target.value)} /></label>
              <label>Paint coats<input type="number" min="1" step="1" value={assumptions.coatsOfPaint} onChange={(event) => updateAssumption('coatsOfPaint', event.target.value)} /></label>
              <label>Volume assumption (CFT / truck load)<input type="number" min="1" step="1" value={assumptions.cftPerTruckLoad} onChange={(event) => updateAssumption('cftPerTruckLoad', event.target.value)} /></label>
              <label>Steel conversion (kg / listed piece)<input type="number" min="1" step="1" value={assumptions.kgPerSteelPiece} onChange={(event) => updateAssumption('kgPerSteelPiece', event.target.value)} /></label>
              <label>Basic baseline (₹ / sq. ft.)<input type="number" min="0" step="50" value={assumptions.basicRatePerSqFt} onChange={(event) => updateAssumption('basicRatePerSqFt', event.target.value)} /></label>
              <label>Standard baseline (₹ / sq. ft.)<input type="number" min="0" step="50" value={assumptions.standardRatePerSqFt} onChange={(event) => updateAssumption('standardRatePerSqFt', event.target.value)} /></label>
              <label>Premium baseline (₹ / sq. ft.)<input type="number" min="0" step="50" value={assumptions.premiumRatePerSqFt} onChange={(event) => updateAssumption('premiumRatePerSqFt', event.target.value)} /></label>
              <label>Luxury baseline (₹ / sq. ft.)<input type="number" min="0" step="50" value={assumptions.luxuryRatePerSqFt} onChange={(event) => updateAssumption('luxuryRatePerSqFt', event.target.value)} /></label>
              <label>Commercial factor<input type="number" min="0" step="0.05" value={assumptions.commercialFactor} onChange={(event) => updateAssumption('commercialFactor', event.target.value)} /></label>
              <label>Renovation factor<input type="number" min="0" step="0.05" value={assumptions.renovationFactor} onChange={(event) => updateAssumption('renovationFactor', event.target.value)} /></label>
              <label>Materials share of total (%)<input type="number" min="0" max="100" value={assumptions.materialShare} onChange={(event) => updateAssumption('materialShare', event.target.value)} /></label>
              <label>Labour share of total (%)<input type="number" min="0" max="100" value={assumptions.labourShare} onChange={(event) => updateAssumption('labourShare', event.target.value)} /></label>
              <label>Other expenses share (%)<input type="number" min="0" max="100" value={assumptions.otherShare} onChange={(event) => updateAssumption('otherShare', event.target.value)} /></label>
              <label>Contingency share (%)<input type="number" min="0" max="100" value={assumptions.contingencyShare} onChange={(event) => updateAssumption('contingencyShare', event.target.value)} /></label>
            </div>
          </details>

          <div className="planning-table-wrap">
            <table className="planning-material-table">
              <thead><tr><th>Material</th><th>Quantity incl. waste</th><th>Wastage allowance</th><th>Catalog product / unit price</th><th>Estimated catalog amount</th><th>Availability listed</th><th><span className="sr-only">Action</span></th></tr></thead>
              <tbody>
                {materialRows.map((row) => (
                  <tr key={row.key}>
                    <td><strong>{row.label}</strong><a href={row.route}>Browse category</a></td>
                    <td>{row.quantity.toLocaleString('en-IN')} {row.unit}</td>
                    <td>{row.wastageQuantity ? `${row.wastagePercent}% · +${row.wastageQuantity.toLocaleString('en-IN')} ${row.unit}` : '—'}</td>
                    <td>{row.quantityUnit && row.selectedProduct ? <><select aria-label={`Catalog product for ${row.label}`} value={row.selectedProduct.id} onChange={(event) => setSelectedProducts((current) => ({ ...current, [row.key]: event.target.value }))}>{row.catalogProducts.filter((product) => getProductCapacity(product, row.quantityUnit) > 0 || (row.key === 'steel' && product.unit === 'piece')).map((product) => <option key={product.id} value={product.id}>{product.brand} · {product.title} · {formatCurrency(product.price)}/{product.unit}</option>)}</select>{row.hasPriceBasis && <><small className="planning-conversion">{row.conversionLabel}</small>{row.selectedProduct.bulk && <small className="planning-conversion">{row.bulkApplied ? 'Contractor tier applied: ' : 'Listed contractor tier: '}{row.selectedProduct.bulk}</small>}</>}</> : <span className="planning-muted">No compatible catalog unit / rate</span>}</td>
                    <td>{row.hasPriceBasis ? <><strong>{formatCurrency(row.totalPrice)}</strong><small>{formatCurrency(row.unitPrice)} / {row.selectedProduct.unit}</small></> : <span className="planning-muted">Unit conversion or current catalog rate unavailable</span>}</td>
                    <td>{row.selectedProduct?.stock || 'Not listed'}</td>
                    <td>{row.hasPriceBasis ? <button className="planning-add-button" type="button" onClick={() => addMaterial(row)} aria-label={`Add ${row.label} to cart`}><Plus size={16} /> Add</button> : <a className="planning-shop-link" href={row.route}>Shop <ArrowRight size={14} /></a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="planning-catalog-actions">
            <div><span>Catalog-priced subtotal for selectable rows</span><strong>{formatCurrency(pricedRows.reduce((total, row) => total + row.totalPrice, 0))}</strong><small>Partial marketplace reference only; not the full project material budget.</small></div>
            <button type="button" onClick={addAllPricedMaterials} disabled={!pricedRows.length}><ShoppingCart size={17} /> Add {pricedRows.length} available lines to cart</button>
          </div>
          {addedMessage && <p className="planning-status" role="status">{addedMessage}</p>}
        </section>

        <section className="planning-section planning-location-note">
          <div className="planning-location-icon"><MapPin size={20} /></div>
          <div><h2>Localize your project brief</h2><p>{project.city || project.pincode ? `Project location entered: ${[project.city, project.pincode].filter(Boolean).join(' · ')}.` : 'Add a city or pincode in your project brief to keep the project details together.'} Current catalog rates and estimates do not change by location. Supplier comparisons, delivery fees and historical trends require a verified pricing service, which is not connected in this project.</p></div>
          <a href="/category">Check catalog <ArrowRight size={15} /></a>
        </section>
      </div>
    </main>
  );
}
