import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container page">
      <div className="card" style={{ textAlign: 'center', padding: 'var(--sp-8) var(--sp-5)' }}>
        <h1 className="page-title">Page not found</h1>
        <p className="page-subtitle">That page doesn’t exist.</p>
        <Link to="/" className="btn">
          Back to shop
        </Link>
      </div>
    </div>
  );
}
