import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SellerLoginUnavailable() {
  const navigate = useNavigate();

  return (
    <main className="page-width inner-page">
      <div className="breadcrumb">
        <a href="/">Home</a>
        <ArrowLeft size={13} />
        <span>Seller Access</span>
      </div>

      <div className="auth-shell">
        <div className="auth-card main-card" style={{ maxWidth: 520, margin: '0 auto' }}>
          <span className="section-kicker" style={{ color: '#b45309' }}><ShieldAlert size={16} /> Seller Access Temporarily Paused</span>
          <h1 style={{ marginTop: 8 }}>Seller Login Temporarily Unavailable</h1>
          <p style={{ marginTop: 10, color: 'var(--muted)', fontSize: 15, lineHeight: 1.6 }}>
            Seller access is temporarily paused. Please check back soon.
          </p>
          <button className="auth-submit-button" onClick={() => navigate('/')} style={{ marginTop: 24 }}>
            Back to Home
          </button>
        </div>
      </div>
    </main>
  );
}
