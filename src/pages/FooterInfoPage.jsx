import { Link } from 'react-router-dom';
import { ArrowLeft, CircleAlert } from 'lucide-react';

const informationPages = {
  'privacy-policy': {
    title: 'Privacy Policy',
    description: 'Information about how personal information is handled on Constructor.',
    notice: 'This is not a finalized privacy policy. Company and legal review is required before publication.',
    items: [
      'Confirm the personal information collected through accounts, orders, seller tools, and support.',
      'Document the purposes, lawful basis, and any service providers involved in processing that information.',
      'Confirm retention periods, user rights, security practices, and the official privacy contact.',
    ],
  },
  'terms-and-conditions': {
    title: 'Terms & Conditions',
    description: 'Terms governing use of the Constructor marketplace.',
    notice: 'This is not a finalized set of terms. Company and legal review is required before publication.',
    items: [
      'Confirm the parties to each marketplace transaction and their respective responsibilities.',
      'Review account eligibility, product listings, pricing, payment, order changes, and dispute handling.',
      'Confirm applicable liability language, governing law, jurisdiction, and the official contact for notices.',
    ],
  },
  'shipping-policy': {
    title: 'Shipping Policy',
    description: 'Information about delivery and order fulfilment.',
    notice: 'Shipping terms have not been confirmed for publication. Company review is required.',
    items: [
      'Confirm serviceable locations and how delivery availability is determined.',
      'Publish verified delivery estimates, charges, order cut-offs, and handover requirements.',
      'Explain how delays, failed delivery attempts, and shipment issues are handled.',
    ],
  },
  'cancellation-refund-policy': {
    title: 'Cancellation & Refund Policy',
    description: 'Information about order cancellation, returns, and refunds.',
    notice: 'Cancellation and refund terms have not been confirmed for publication. Company and legal review is required.',
    items: [
      'Confirm which orders or products may be cancelled or returned and the applicable time limits.',
      'Document the request process, inspection requirements, and responsibility of sellers and the marketplace.',
      'Confirm refund methods, processing timelines, deductions, and the official support contact.',
    ],
  },
  'seller-guidelines': {
    title: 'Seller Guidelines',
    description: 'Requirements and information for sellers using Constructor.',
    notice: 'Seller rules and commercial terms require company confirmation before publication.',
    items: [
      'Confirm onboarding, verification, product quality, listing, and inventory requirements.',
      'Document order acceptance, fulfilment, customer support, and restricted seller practices.',
      'Confirm fees, settlement schedules, dispute handling, and seller escalation contacts.',
    ],
  },
  'about-us': {
    title: 'About Constructor',
    description: 'Materials for every build.',
    notice: '',
    items: ['Constructor is a marketplace for construction materials, with product categories and planning tools for building projects.'],
  },
  'contact-us': {
    title: 'Contact Us',
    description: 'Reach the Constructor team using the verified contact options shown below.',
    notice: 'Official contact details will appear here when configured by the company.',
    items: [],
  },
  careers: {
    title: 'Careers',
    description: 'Explore opportunities to work with Constructor.',
    notice: 'Career opportunities and application instructions have not been configured yet.',
    items: [],
  },
  faq: {
    title: 'Frequently Asked Questions',
    description: 'Quick links to information available on Constructor.',
    notice: '',
    items: [
      'Browse products by selecting All Products or a material category.',
      'Use Contractor Pricing to access the building estimator, BOQ generator, material calculator, and project tools.',
      'Delivery, cancellation, and refund terms are pending company confirmation. See the relevant policy pages for the current review status.',
    ],
  },
  'seller-support': {
    title: 'Seller Support',
    description: 'Seller resources and the current support contact configuration.',
    notice: 'Seller support contacts and service details have not been configured yet.',
    items: ['Visit the Seller Dashboard to access the existing seller workspace.'],
  },
  'new-arrivals': {
    title: 'New Arrivals',
    description: 'Recently added construction materials.',
    notice: 'A new-arrivals collection is not configured for the current catalog.',
    items: [],
  },
};

export default function FooterInfoPage({ slug }) {
  const page = informationPages[slug];
  if (!page) {
    return <main className="footer-info-page"><h1>Page not found</h1><Link to="/">Return to Constructor</Link></main>;
  }

  const contactEmail = import.meta.env.VITE_COMPANY_EMAIL?.trim();
  const supportPhone = import.meta.env.VITE_SUPPORT_PHONE?.trim();
  const address = import.meta.env.VITE_BUSINESS_ADDRESS?.trim();

  return <main className="footer-info-page">
    <Link className="footer-info-back" to="/"><ArrowLeft size={15} /> Back to Constructor</Link>
    <header>
      <span className="footer-info-eyebrow">Constructor information</span>
      <h1>{page.title}</h1>
      <p>{page.description}</p>
    </header>
    {page.notice && <div className="footer-info-notice" role="note"><CircleAlert size={18} /><p>{page.notice}</p></div>}
    {page.items.length > 0 && <section className="footer-info-content">
      <h2>{slug === 'faq' ? 'Helpful information' : 'Details to review'}</h2>
      <ul>{page.items.map((item) => <li key={item}>{item}</li>)}</ul>
    </section>}
    {slug === 'contact-us' && (contactEmail || supportPhone || address) && <section className="footer-info-content">
      <h2>Configured company contacts</h2>
      <ul>
        {contactEmail && <li>Business email: <a href={`mailto:${contactEmail}`}>{contactEmail}</a></li>}
        {supportPhone && <li>Customer support: <a href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}>{supportPhone}</a></li>}
        {address && <li>Business address: {address}</li>}
      </ul>
    </section>}
    {slug === 'faq' && <nav className="footer-info-related" aria-label="Related information">
      <Link to="/shipping-policy">Shipping Policy</Link>
      <Link to="/cancellation-refund-policy">Cancellation &amp; Refund Policy</Link>
      <Link to="/contact-us">Contact Us</Link>
    </nav>}
    {slug === 'seller-support' && <Link className="footer-info-action" to="/seller/dashboard">Open Seller Dashboard</Link>}
  </main>;
}
