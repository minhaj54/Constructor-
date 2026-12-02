import { ArrowRight, BarChart3, Calculator, ClipboardList, Clock3, FileText, HardHat, Layers3, UsersRound, Wallet } from 'lucide-react';

const tools = [
  { title: 'Building Cost Estimator', description: 'Estimate construction costs by area, quality, project type and floor count.', href: '/contractor-pricing/estimator', icon: Calculator, tag: 'Project planning' },
  { title: 'BOQ Generator', description: 'Prepare a material bill of quantities from catalog products and editable quantities.', href: '/contractor-pricing/boq', icon: ClipboardList, tag: 'Materials schedule' },
  { title: 'Material Calculator', description: 'Calculate preliminary material quantities and price them against catalog items.', href: '/contractor-pricing/material-calculator', icon: Layers3, tag: 'Quantity planning' },
  { title: 'Supplier Comparison', description: 'Compare listed product and brand rates from the current Constructor catalog.', href: '/contractor-pricing/suppliers', icon: BarChart3, tag: 'Catalog rates' },
  { title: 'Contractor Quotation', description: 'Build a printable material quotation from catalog products and project details.', href: '/contractor-pricing/quotation', icon: FileText, tag: 'Quote builder' },
  { title: 'Project Management', description: 'Save local project briefs, budgets and status notes in this browser.', href: '/contractor-pricing/projects', icon: HardHat, tag: 'Project workspace' },
  { title: 'Budget Planner', description: 'Allocate your target budget across project stages and track the remaining balance.', href: '/contractor-pricing/budget-planner', icon: Wallet, tag: 'Budget control' },
  { title: 'Construction Timeline', description: 'Plan construction stages, target dates and completion status.', href: '/contractor-pricing/timeline', icon: Clock3, tag: 'Schedule' },
  { title: 'Labour Cost Calculator', description: 'Estimate crew costs using your own trade rates, headcount and working days.', href: '/contractor-pricing/labour-calculator', icon: UsersRound, tag: 'Labour planning' },
];

export default function ContractorPricingPage() {
  return (
    <main className="contractor-planning-page contractor-pricing-hub">
      <section className="planning-hero">
        <div className="planning-shell">
          <div className="planning-breadcrumb"><a href="/">Home</a><ArrowRight size={14} /><span>Contractor Pricing</span></div>
          <div className="planning-hero-content">
            <div>
              <span className="planning-eyebrow"><HardHat size={15} /> CONSTRUCTOR CONTRACTOR WORKSPACE</span>
              <h1>Plan smarter.<br /><span>Build with confidence.</span></h1>
              <p>Practical tools for project estimates, material planning, budgets, quotations and timelines.</p>
            </div>
            <a className="contractor-hub-primary" href="/contractor-pricing/estimator">Start a cost estimate <ArrowRight size={16} /></a>
          </div>
        </div>
      </section>
      <section className="planning-shell contractor-hub-content">
        <div className="contractor-hub-heading"><div><span className="planning-eyebrow">YOUR PROJECT TOOLKIT</span><h2>Explore contractor tools</h2><p>Each tool opens in its own workspace. Estimates are approximate and local to this prototype unless noted.</p></div><span className="contractor-tool-count">09 TOOLS</span></div>
        <div className="contractor-tool-grid">
          {tools.map(({ title, description, href, icon: Icon, tag }, index) => (
            <article className="contractor-tool-card" key={href}>
              <div className="contractor-tool-card-top"><span className="contractor-tool-icon"><Icon size={20} /></span><span className="contractor-tool-index">{String(index + 1).padStart(2, '0')}</span></div>
              <span className="contractor-tool-tag">{tag}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <a href={href}>Explore Now <ArrowRight size={15} /></a>
            </article>
          ))}
        </div>
        <p className="planning-footnote">Supplier-wise live pricing, location-based rate changes, online plan analysis and cloud project collaboration are not connected in this build. Pages clearly identify when a value comes from the current catalog or an editable assumption.</p>
      </section>
    </main>
  );
}
