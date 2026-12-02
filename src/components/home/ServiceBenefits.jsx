import { BadgeCheck, Building2, ClipboardCheck, CreditCard, ReceiptText } from 'lucide-react';

const benefits = [
  { icon: BadgeCheck, title: 'Genuine Products', copy: 'Product listings are reviewed before catalog approval.' },
  { icon: Building2, title: 'Trusted Brands', copy: 'Browse established names featured in our brand catalog.' },
  { icon: ClipboardCheck, title: 'Verified Sellers', copy: 'Seller KYC status is tracked for marketplace review.' },
  { icon: CreditCard, title: 'Secure Payments', copy: 'Payment methods and order status are recorded in order tools.' },
  { icon: ReceiptText, title: 'GST Invoicing', copy: 'GST and invoice actions are available in order management.' },
];

export default function ServiceBenefits() {
  return <section className="service-benefits" aria-labelledby="trust-guarantee-title">
    <header className="service-benefits-heading">
      <h2 id="trust-guarantee-title">Building Trust, One Project at a Time</h2>
      <p>Everything you need for a reliable construction purchase.</p>
    </header>
    <div className="service-benefits-inner">
      {benefits.map(({ icon: Icon, title, copy }) => <article className="service-benefit" key={title}>
        <span className="service-benefit-icon"><Icon size={21} aria-hidden="true" /></span>
        <div><h3>{title}</h3><p>{copy}</p></div>
      </article>)}
    </div>
  </section>;
}
