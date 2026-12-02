import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const initialTrades = [
  { trade: 'Mason', workers: 2, days: 20, dailyRate: 900 },
  { trade: 'Helper', workers: 3, days: 20, dailyRate: 600 },
  { trade: 'Electrician', workers: 1, days: 8, dailyRate: 1000 },
];
const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function LabourCostCalculatorPage() {
  const [trades, setTrades] = useState(initialTrades);
  const totals = useMemo(() => trades.map((item, index) => ({ ...item, index, total: Math.max(0, Number(item.workers) || 0) * Math.max(0, Number(item.days) || 0) * Math.max(0, Number(item.dailyRate) || 0) })), [trades]);
  const total = totals.reduce((sum, item) => sum + item.total, 0);

  function updateTrade(index, changes) {
    setTrades((current) => current.map((trade, tradeIndex) => tradeIndex === index ? { ...trade, ...changes } : trade));
  }

  return (
    <ContractorToolLayout eyebrow="CREW COST PLANNING" title="Labour Cost Calculator" description="Estimate crew labour costs using daily rates, headcount and work days entered by you.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">TRADE-WISE LABOUR PLAN</span><h2>Build your crew estimate</h2><p>Starting rates are editable placeholders, not market wage data. Confirm local wages and statutory costs before budgeting.</p></div><button className="planning-link" onClick={() => setTrades((current) => [...current, { trade: '', workers: 1, days: 1, dailyRate: 0 }])}><Plus size={14} /> Add trade</button></div>
        <div className="planning-table-wrap"><table className="planning-material-table contractor-data-table"><thead><tr><th>Trade</th><th>Workers</th><th>Days</th><th>Daily rate (₹)</th><th>Estimated total</th><th><span className="sr-only">Remove</span></th></tr></thead><tbody>{totals.map((line) => <tr key={line.index}><td><input className="contractor-qty-input contractor-trade-input" value={line.trade} aria-label="Trade name" onChange={(event) => updateTrade(line.index, { trade: event.target.value })} placeholder="Trade name" /></td><td><input className="contractor-qty-input" type="number" min="0" value={line.workers} aria-label="Number of workers" onChange={(event) => updateTrade(line.index, { workers: event.target.value })} /></td><td><input className="contractor-qty-input" type="number" min="0" value={line.days} aria-label="Number of days" onChange={(event) => updateTrade(line.index, { days: event.target.value })} /></td><td><input className="contractor-qty-input" type="number" min="0" value={line.dailyRate} aria-label="Daily rate" onChange={(event) => updateTrade(line.index, { dailyRate: event.target.value })} /></td><td><strong>{money(line.total)}</strong></td><td><button className="contractor-remove-row" aria-label={`Remove ${line.trade || 'trade'}`} onClick={() => setTrades((current) => current.filter((_, index) => index !== line.index))}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>
        <div className="planning-catalog-actions"><div><span>Estimated labour total</span><strong>{money(total)}</strong><small>Workers × work days × your daily rate. Overtime, benefits, taxes and equipment excluded.</small></div></div>
      </section>
    </ContractorToolLayout>
  );
}
