import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Spinner from '../components/Spinner.jsx';
import './AuthPage.css';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname ?? '/';

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Spinner full />;
  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setDetails(null);
    setSubmitting(true);
    try {
      await register(form.name, form.email, form.password);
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
        <h1 className="auth-card__title">Create an account</h1>
        <p className="auth-card__subtitle">It takes a few seconds.</p>

        <ErrorBanner message={error} details={details} />

        <form className="stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="label" htmlFor="name">
              Name
            </label>
            <input id="name" className="input" autoComplete="name" required value={form.name} onChange={set('name')} />
          </div>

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
              value={form.email}
              onChange={set('email')}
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
              autoComplete="new-password"
              required
              value={form.password}
              onChange={set('password')}
            />
            <span className="hint">At least 8 characters, including a letter and a number.</span>
          </div>

          <button type="submit" className="btn btn--lg btn--block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-card__alt">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
