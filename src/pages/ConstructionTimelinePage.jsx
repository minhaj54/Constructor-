import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import ContractorToolLayout from '../components/ContractorToolLayout';

const initialStages = [
  { name: 'Site preparation & excavation', days: 7, status: 'Not started' },
  { name: 'Foundation', days: 14, status: 'Not started' },
  { name: 'RCC structure', days: 35, status: 'Not started' },
  { name: 'Brickwork & roofing', days: 28, status: 'Not started' },
  { name: 'Plumbing & electrical', days: 18, status: 'Not started' },
  { name: 'Flooring & painting', days: 24, status: 'Not started' },
  { name: 'Doors & final finishing', days: 14, status: 'Not started' },
];

export default function ConstructionTimelinePage() {
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [stages, setStages] = useState(initialStages);
  const scheduled = useMemo(() => {
    let cursor = new Date(`${startDate}T00:00:00`);
    return stages.map((stage, index) => {
      const start = new Date(cursor);
      const days = Math.max(0, Number(stage.days) || 0);
      cursor = new Date(start);
      cursor.setDate(cursor.getDate() + days);
      return { ...stage, index, start: start.toLocaleDateString(), finish: new Date(cursor.getTime() - 86400000).toLocaleDateString() };
    });
  }, [stages, startDate]);

  function updateStage(index, changes) {
    setStages((current) => current.map((stage, itemIndex) => itemIndex === index ? { ...stage, ...changes } : stage));
  }

  return (
    <ContractorToolLayout eyebrow="PROJECT SCHEDULE" title="Construction Timeline" description="Sequence project stages, adjust illustrative durations and track their status.">
      <section className="planning-section contractor-workspace">
        <div className="planning-section-heading"><div><span className="planning-eyebrow">STAGE-BY-STAGE SCHEDULE</span><h2>Construction milestones</h2><p>Durations are editable planning placeholders. They are not a contractor’s committed schedule.</p></div><label className="contractor-date-field">Planned start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label></div>
        <div className="contractor-timeline">{scheduled.map((stage) => <article key={stage.index}><span className="contractor-timeline-marker">{stage.index + 1}</span><div className="contractor-timeline-copy"><strong>{stage.name}</strong><span>{stage.start} – {stage.finish}</span></div><label>Days<input type="number" min="0" value={stage.days} onChange={(event) => updateStage(stage.index, { days: event.target.value })} /></label><select aria-label={`Status for ${stage.name}`} value={stage.status} onChange={(event) => updateStage(stage.index, { status: event.target.value })}><option>Not started</option><option>In progress</option><option>Complete</option><option>On hold</option></select><button className="contractor-remove-row" aria-label={`Remove ${stage.name}`} onClick={() => setStages((current) => current.filter((_, index) => index !== stage.index))}><Trash2 size={15} /></button></article>)}</div>
        <button className="planning-link contractor-timeline-add" onClick={() => setStages((current) => [...current, { name: `New stage ${current.length + 1}`, days: 7, status: 'Not started' }])}><Plus size={14} /> Add stage</button>
        <div className="planning-catalog-actions"><div><span>Illustrative planned duration</span><strong>{stages.reduce((total, stage) => total + Math.max(0, Number(stage.days) || 0), 0)} calendar days</strong><small>Actual timing depends on permits, weather, site readiness and contractor sequencing.</small></div></div>
      </section>
    </ContractorToolLayout>
  );
}
