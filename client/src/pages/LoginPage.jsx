import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Spinner from '../components/Spinner.jsx';
import './AuthPage.css';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Spinner full />;
  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setDetails(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setDetails(err.details);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page auth-page">
      <div className="auth-card card">
        <h1 className="auth-card__title">Log in</h1>
        <p className="auth-card__subtitle">Your cart is saved to your account.</p>

        <ErrorBanner message={error} details={details} />

        <form className="stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn--lg btn--block" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-card__alt">
          New here? <Link to="/register">Create an account</Link>
        </p>

        <p className="hint auth-card__demo">
          Demo account: <code>demo@example.com</code> / <code>Password123!</code>
        </p>
      </div>
    </div>
  );
}
