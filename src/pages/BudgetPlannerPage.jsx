import { useMemo, useState } from 'react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const defaultStages = [
  { name: 'Site preparation & foundation', share: 18, actual: 0 },
  { name: 'RCC structure & roofing', share: 30, actual: 0 },
  { name: 'Brickwork & plaster', share: 17, actual: 0 },
  { name: 'Plumbing & electrical', share: 12, actual: 0 },
  { name: 'Flooring & painting', share: 15, actual: 0 },
  { name: 'Doors & final finishing', share: 8, actual: 0 },
];
const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function BudgetPlannerPage() {
  const [budget, setBudget] = useState(2000000);
  const [stages, setStages] = useState(defaultStages);
  const allocatedShare = stages.reduce((sum, stage) => sum + Number(stage.share || 0), 0);
  const allocation = useMemo(() => stages.map((stage, index) => ({ ...stage, index, planned: Number(budget) * Number(stage.share || 0) / 100, variance: Number(stage.actual || 0) - Number(budget) * Number(stage.share || 0) / 100 })), [stages, budget]);
  const unallocated = Number(budget) * Math.max(0, 100 - allocatedShare) / 100;

  function updateStage(index, changes) {
    setStages((current) => current.map((stage, itemIndex) => itemIndex === index ? { ...stage, ...changes } : stage));
  }

  return (
    <ContractorToolLayout eyebrow="PROJECT BUDGET CONTROL" title="Budget Planner" description="Set a project budget, allocate it to major construction stages and enter actual costs to see overruns.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">BUDGET & ACTUALS</span><h2>Plan the allocation</h2><p>Stage shares are planning placeholders and can be edited. Actual amounts are entered by you.</p></div></div>
        <div className="planning-budget-toolbar"><label>Total project budget (₹)<input type="number" min="0" value={budget} onChange={(event) => setBudget(Math.max(0, Number(event.target.value) || 0))} /></label><div><span>Allocated</span><strong>{allocatedShare}%</strong></div><div><span>Unallocated balance</span><strong>{money(unallocated)}</strong></div></div>
        {allocatedShare > 100 && <p className="planning-overrun-alert" role="alert">Stage allocations exceed the total budget by {allocatedShare - 100}%.</p>}
        <div className="planning-budget-stage-list">{allocation.map((stage) => <article key={stage.name}>
          <div className="planning-budget-stage-title"><strong>{stage.name}</strong><span>Plan {money(stage.planned)}</span></div>
          <div className="planning-budget-stage-fields"><label>Allocation (%)<input type="number" min="0" value={stage.share} onChange={(event) => updateStage(stage.index, { share: event.target.value })} /></label><label>Actual spent (₹)<input type="number" min="0" value={stage.actual} onChange={(event) => updateStage(stage.index, { actual: event.target.value })} /></label><strong className={stage.variance > 0 ? 'is-over-budget' : ''}>{stage.variance > 0 ? `${money(stage.variance)} over plan` : `${money(Math.abs(stage.variance))} remaining`}</strong></div>
          <div className="planning-budget-progress"><span style={{ width: `${stage.planned > 0 ? Math.min(100, Number(stage.actual) / stage.planned * 100) : Number(stage.actual) > 0 ? 100 : 0}%` }} /></div>
          {stage.variance > 0 && <p className="planning-overrun-alert" role="status">Cost overrun: actual spending is above this stage’s allocation.</p>}
        </article>)}</div>
        <p className="planning-footnote">Changing allocation percentages does not change the overall project cost estimate. This budget plan is saved for this page session only.</p>
      </section>
    </ContractorToolLayout>
  );
}
