import { useState } from 'react';
import { FileText, Headphones } from 'lucide-react';

const I18N = {
  en: {
    support: 'Customer Support',
    subtitle: 'Support tickets are not yet backed by a database table. Schema changes are required before this module can be fully implemented.',
    heading: 'Support tickets',
    description: 'Resolve customer and seller tickets and protect marketplace quality.',
    noTable: 'No support_tickets table exists in the MySQL database.',
    gap: 'Database gap',
    proposed: 'Proposed schema: support_tickets',
    columns: [
      'id (int PK auto_increment)',
      'user_id (int FK -> users.id)',
      'subject (varchar 200)',
      'category (enum: billing, technical, delivery, account, other)',
      'priority (enum: low, medium, high, urgent)',
      'status (enum: open, in_progress, waiting_for_customer, resolved, closed)',
      'assigned_to (int FK -> users.id, nullable)',
      'customer_message (text)',
      'admin_reply (text, nullable)',
      'internal_notes (text, nullable)',
      'resolved_at (timestamp, nullable)',
      'created_at (timestamp)',
      'updated_at (timestamp)',
    ],
    features: [
      'Support dashboard with ticket counts by status',
      'Ticket listing with search, category, priority, status filters',
      'Ticket details with customer information',
      'Assign support agent/admin',
      'Internal notes (admin-only)',
      'Customer replies',
      'Resolution history',
      'Ticket search and filters',
    ],
    note: 'Ticket statuses: Open, In Progress, Waiting for Customer, Resolved, Closed.',
    doNotExecute: 'Do not execute schema changes without approval. See PHASE_6_PENDING_ISSUES.md.',
  },
  hi: {
    support: 'ग्राहक सहायता',
    subtitle: 'सपोर्ट टिकट अभी तक डेटाबेस टेबल द्वारा समर्थित नहीं हैं। इस मॉड्यूल को पूरी तरह से लागू करने से पहले स्कीमा परिवर्तन आवश्यक हैं।',
    heading: 'सपोर्ट टिकट',
    description: 'ग्राहक और विक्रेता टिकट हल करें और मार्केटप्लेस गुणवत्ता की रक्षा करें।',
    noTable: 'मायएसक्यूएल डेटाबेस में कोई support_tickets टेबल मौजूद नहीं है।',
    gap: 'डेटाबेस अंतर',
    proposed: 'प्रस्तावित स्कीमा: support_tickets',
    columns: [
      'id (int PK auto_increment)',
      'user_id (int FK -> users.id)',
      'subject (varchar 200)',
      'category (enum: billing, technical, delivery, account, other)',
      'priority (enum: low, medium, high, urgent)',
      'status (enum: open, in_progress, waiting_for_customer, resolved, closed)',
      'assigned_to (int FK -> users.id, nullable)',
      'customer_message (text)',
      'admin_reply (text, nullable)',
      'internal_notes (text, nullable)',
      'resolved_at (timestamp, nullable)',
      'created_at (timestamp)',
      'updated_at (timestamp)',
    ],
    features: [
      'स्थिति के अनुसार टिकट गिनती के साथ सपोर्ट डैशबोर्ड',
      'खोज, श्रेणी, प्राथमिकता, स्थिति फिल्टर के साथ टिकट सूची',
      'ग्राहक जानकारी के साथ टिकट विवरण',
      'सपोर्ट एजेंट/प्रशासक को असाइन करें',
      'आंतरिक नोट्स (केवल प्रशासक)',
      'ग्राहक उत्तर',
      'समाधान इतिहास',
      'टिकट खोज और फिल्टर',
    ],
    note: 'टिकट स्थितियां: Open, In Progress, Waiting for Customer, Resolved, Closed.',
    doNotExecute: 'अनुमति के बिना स्कीमा परिवर्तन निष्पादित न करें। PHASE_6_PENDING_ISSUES.md देखें।',
  },
};

export default function SupportManagementPage({ language = 'en' }) {
  const t = I18N[language] || I18N.en;

  return (
    <section className="sa-card">
      <div className="sa-page-heading">
        <div>
          <span className="sa-eyebrow">{t.support}</span>
          <h1>Support management</h1>
          <p>{t.subtitle}</p>
        </div>
      </div>

      <div className="sa-alert info" role="alert" style={{ border: '1px solid #e8dfbd', background: '#fffaf0', color: '#75643a' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Headphones size={16} />
          <div>
            <strong style={{ display: 'block', marginBottom: 4 }}>{t.gap}</strong>
            <p style={{ margin: 0, fontSize: 11 }}>{t.noTable}</p>
          </div>
        </div>
      </div>

      <div className="sa-empty-module" style={{ textAlign: 'left', maxWidth: 700 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <FileText size={24} style={{ color: '#8b978e' }} />
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>{t.heading}</h2>
            <p style={{ margin: '4px 0 0', fontSize: 11, color: '#829087' }}>{t.description}</p>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 12 }}>{t.proposed}</h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#5e6a61' }}>
            {t.columns.map((col, i) => (<li key={i}>{col}</li>))}
          </ul>
        </div>

        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: '0 0 6px', fontSize: 12 }}>Planned features</h3>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#5e6a61' }}>
            {t.features.map((feature, i) => (<li key={i}>{feature}</li>))}
          </ul>
        </div>

        <p style={{ margin: 0, fontSize: 10, color: '#a33b2c', fontWeight: 800 }}>{t.note}</p>
        <p style={{ margin: '6px 0 0', fontSize: 10, color: '#829087' }}>{t.doNotExecute}</p>
      </div>
    </section>
  );
}
