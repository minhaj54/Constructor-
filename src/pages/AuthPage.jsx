import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Store } from 'lucide-react';
import { useState } from 'react';
import { SELLER_LOGIN_ENABLED } from '../config/sellerLoginFlag';

export default function AuthPage({ role, onLogin }) {
  const isSeller = role === 'seller' && SELLER_LOGIN_ENABLED;
  const isAdmin = role === 'admin';
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submitSellerLogin(event) {
    event.preventDefault();
    setError('');

    if (!SELLER_LOGIN_ENABLED) {
      setError('Seller login is temporarily disabled. Please check back soon.');
      return;
    }

    if (!credentials.email || !credentials.password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      await onLogin('seller', credentials);
    } catch (loginError) {
      setError(loginError.message || 'Seller sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-width inner-page">
      <div className="breadcrumb">
        <a href="/">Home</a>
        <ArrowRight size={13} />
        <span>{isSeller ? 'Seller Access' : isAdmin ? 'Admin Access' : 'Portal Access'}</span>
      </div>

      <div className="auth-shell">
        <div className="auth-card main-card">
          <span className="section-kicker">Secure workspace</span>
          <h1>{isSeller ? 'Seller login' : isAdmin ? 'Admin login' : 'Choose your workspace'}</h1>
          <p>
            {isSeller
              ? 'Manage your catalog, pricing, and inventory from a dedicated seller portal.'
              : isAdmin
                ? 'Review listings, approve products, and track marketplace performance.'
                : 'Select the workspace you need to access.'}
          </p>

          {!role && (
            <div className="auth-role-grid">
              {SELLER_LOGIN_ENABLED && (
                <button className="auth-role-card" onClick={() => onLogin('seller')}>
                  <span className="auth-icon seller"><Store size={22} /></span>
                  <strong>Seller</strong>
                  <small>Catalog, pricing, delivery, inventory</small>
                </button>
              )}

              <button className="auth-role-card" onClick={() => onLogin('admin')}>
                <span className="auth-icon admin"><ShieldCheck size={22} /></span>
                <strong>Admin</strong>
                <small>Approvals, orders, marketplace controls</small>
              </button>
            </div>
          )}

          {isSeller && (
            <form className="auth-actions" onSubmit={submitSellerLogin} noValidate>
              <div className="auth-field-group">
                <label htmlFor="seller-email">Email address</label>
                <div className="auth-input-wrapper">
                  <Mail size={18} />
                  <input
                    id="seller-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    placeholder="you@company.com"
                    value={credentials.email}
                    onChange={(event) => setCredentials({ ...credentials, email: event.target.value })}
                  />
                </div>
                <span className="auth-field-hint">We will never share your email.</span>
              </div>

              <div className="auth-field-group">
                <label htmlFor="seller-password">Password</label>
                <div className="auth-input-wrapper">
                  <Lock size={18} />
                  <input
                    id="seller-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={credentials.password}
                    onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit-button" type="submit" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign in securely'}
              </button>
              <a className="auth-back-link" href="/login">
                Back to role selector
              </a>
            </form>
          )}

          {isAdmin && (
            <div className="auth-actions">
              <button className="auth-submit-button" onClick={() => onLogin(role)}>
                Enter admin panel
              </button>
              <a className="auth-back-link" href="/login">Back to role selector</a>
            </div>
          )}
        </div>

        <div className="auth-card info-card">
          <h3>{isSeller ? 'Seller account access' : 'Workspace access'}</h3>
          <p>{isSeller
            ? 'Sign in with an approved seller account. Seller access is verified by the server and stored in an HTTP-only session cookie.'
            : 'Seller accounts require server-verified credentials. This project has no demo seller account.'}</p>
        </div>
      </div>
    </main>
  );
}
