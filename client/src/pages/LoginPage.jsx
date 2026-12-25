import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart3, BellRing, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('demo@subguard.app');
    setPassword('Password123!');
    setError('');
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
          <h1>Stay ahead of every recurring charge.</h1>
          <p>
            SubGuard turns scattered subscriptions, free trials, and annual renewals into one calm,
            predictable spending dashboard.
          </p>
          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <BarChart3 size={18} />
              <span>Automatic monthly normalization across weekly, quarterly, and annual plans</span>
            </div>
            <div className="auth-feature-item">
              <BellRing size={18} />
              <span>30-day renewal feed and free-trial expiration alerts</span>
            </div>
            <div className="auth-feature-item">
              <ShieldCheck size={18} />
              <span>One-click renewal logging, budget caps, and CSV export</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#a5b4fc' }}>
          Built with MongoDB, Express.js, React.js &amp; Node.js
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
          <h2>Sign in</h2>
          <p className="auth-card-subtitle">Access your subscriptions and renewal calendar.</p>

          {error && (
            <div className="alert-banner danger" style={{ marginBottom: '1rem' }}>
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleLogin} noValidate>
            <div className="form-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="auth-divider">or try the seeded demo</div>

          <div className="demo-box">
            <div>
              <strong>Demo email:</strong> <code>demo@subguard.app</code>
            </div>
            <div>
              <strong>Password:</strong> <code>Password123!</code>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 4 }}
              onClick={fillDemoCredentials}
            >
              Fill demo credentials
            </button>
          </div>

          <div className="auth-footer">
            New to SubGuard? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
