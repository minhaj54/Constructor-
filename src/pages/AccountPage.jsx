import { ArrowRight, BriefcaseBusiness, MapPin, ShoppingBag, UserRound } from 'lucide-react';

export default function AccountPage({ b2b, location }) {
  const accountType = b2b ? 'Contractor account' : 'Retail account';

  return (
    <main className="page-width inner-page account-page">
      <div className="breadcrumb">
        <a href="/">Home</a>
        <ArrowRight size={13} />
        <span>Account</span>
      </div>

      <div className="account-hero">
        <div className="account-avatar"><UserRound size={28} /></div>
        <div>
          <span className="section-kicker">Your account</span>
          <h1>{accountType}<span className="lime-text">.</span></h1>
          <p>Manage your shopping preferences and delivery information.</p>
        </div>
      </div>

      <div className="account-grid">
        <section className="account-panel">
          {b2b ? <BriefcaseBusiness size={22} /> : <ShoppingBag size={22} />}
          <h2>{b2b ? 'Contractor shopping' : 'Retail shopping'}</h2>
          <p>
            {b2b
              ? 'Contractor pricing and construction planning tools are available for your projects.'
              : 'Browse construction materials and manage your shopping preferences.'}
          </p>
          <a href={b2b ? '/contractor-pricing' : '/category'} className="text-button">
            {b2b ? 'Explore contractor tools' : 'Browse materials'} <ArrowRight size={15} />
          </a>
        </section>

        <section className="account-panel">
          <MapPin size={22} />
          <h2>Delivery location</h2>
          <p>{location || 'Add a delivery location from the site header.'}</p>
          <p>Use the delivery location control in the site header to change it.</p>
        </section>
      </div>
    </main>
  );
}
