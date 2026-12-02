import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function ContractorToolLayout({ title, eyebrow, description, children }) {
  return (
    <main className="contractor-planning-page">
      <section className="planning-hero">
        <div className="planning-shell">
          <div className="planning-breadcrumb"><a href="/">Home</a><ArrowRight size={14} /><a href="/contractor-pricing">Contractor Pricing</a><ArrowRight size={14} /><span>{title}</span></div>
          <div className="planning-hero-content">
            <div>
              <span className="planning-eyebrow">{eyebrow}</span>
              <h1>{title}<span>.</span></h1>
              <p>{description}</p>
            </div>
            <a className="contractor-tool-back" href="/contractor-pricing"><ArrowLeft size={15} /> All contractor tools</a>
          </div>
        </div>
      </section>
      <div className="planning-shell planning-content">
        <div className="planning-disclaimer" role="note"><strong>Transparent estimates</strong><span>Tool results are planning aids. Rates use available Constructor catalog entries or clearly labeled editable assumptions; they are not live regional supplier quotes or engineer-approved instructions.</span></div>
        {children}
      </div>
    </main>
  );
}
