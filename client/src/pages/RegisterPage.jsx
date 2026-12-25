import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { SUPPORTED_CURRENCIES } from '../utils/format.js';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    monthlyBudget: '150',
    currency: 'USD',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!form.email.trim()) {
      setError('Please provide a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        monthlyBudget: Number(form.monthlyBudget) || 150,
        currency: form.currency,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="auth-hero-brand">
          <div className="brand-mark">
            <ShieldCheck size={20} />
          </div>
          <span>SubGuard</span>
        </div>

        <div>
          <h1>Know what renews before it hits your statement.</h1>
          <p>
            Create a private workspace in seconds. Set your monthly budget cap, pick your preferred
            currency, and start tracking renewals effortlessly.
          </p>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#a5b4fc' }}>
          Your data is scoped securely to your account via JWT authentication.
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-mark" aria-hidden="true">
              <ShieldCheck size={18} />
            </div>
            <span>SubGuard</span>
          </div>
          <h2>Create account</h2>
          <p className="auth-card-subtitle">Start tracking recurring expenses in under a minute.</p>

          {error && (
            <div className="alert-banner danger" style={{ marginBottom: '1rem' }}>
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="reg-name">Full name</label>
              <input
                id="reg-name"
                className="input"
                placeholder="Alex Morgan"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                className="input"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
              />
            </div>

            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="reg-budget">Monthly budget</label>
                <input
                  id="reg-budget"
                  type="number"
                  min="1"
                  className="input"
                  value={form.monthlyBudget}
                  onChange={(e) => setField('monthlyBudget', e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="reg-currency">Currency</label>
                <select
                  id="reg-currency"
                  className="input"
                  value={form.currency}
                  onChange={(e) => setField('currency', e.target.value)}
                >
                  {SUPPORTED_CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
