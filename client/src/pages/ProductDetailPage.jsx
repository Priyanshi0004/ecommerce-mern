import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate, useLocation } from 'react-router-dom';
import { getProductApi } from '../api/products.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/formatPrice.js';
import Spinner from '../components/Spinner.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import QtyStepper from '../components/QtyStepper.jsx';
import './ProductDetailPage.css';

const PLACEHOLDER = '/images/placeholder.svg';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addItem, busy } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getProductApi(id, { signal: controller.signal })
      .then((d) => setProduct(d.product))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  async function handleAdd() {
    // Logged-out users are sent to log in and returned here. We deliberately do
    // NOT replay the add: auto-adding after login is guest-cart merge complexity
    // sneaking in through the side door.
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setAddError(null);
    try {
      await addItem(product._id, qty);
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    } catch (e) {
      setAddError(e.message);
    }
  }

  if (loading) return <Spinner full />;
  if (error) {
    return (
      <div className="container page">
        <ErrorBanner message={error} />
        <Link to="/" className="btn btn--secondary">
          Back to shop
        </Link>
      </div>
    );
  }

  const out = product.countInStock === 0;

  return (
    <div className="container page">
      <nav className="breadcrumb">
        <Link to="/">Shop</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
      </nav>

      <div className="detail">
        <div className="detail__media card">
          <img
            src={product.image}
            alt={product.name}
            width="600"
            height="450"
            onError={(e) => {
              if (e.currentTarget.src.endsWith(PLACEHOLDER)) return;
              e.currentTarget.src = PLACEHOLDER;
            }}
          />
        </div>

        <div className="detail__info">
          <span className="detail__category">{product.category}</span>
          <h1 className="detail__name">{product.name}</h1>
          <p className="detail__price">{formatPrice(product.priceCents)}</p>
          <p className="detail__description">{product.description}</p>

          <p className="detail__stock">
            {out ? (
              <span className="badge badge--out">Out of stock</span>
            ) : product.countInStock <= 3 ? (
              <span className="badge badge--stock">Only {product.countInStock} left</span>
            ) : (
              <span className="badge badge--ok">In stock</span>
            )}
          </p>

          <ErrorBanner message={addError} />

          {out ? (
            <button type="button" className="btn btn--lg btn--block" disabled>
              Out of stock
            </button>
          ) : (
            <div className="detail__actions">
              <QtyStepper qty={qty} max={product.countInStock} disabled={busy} onChange={setQty} />
              <button type="button" className="btn btn--lg detail__add" onClick={handleAdd} disabled={busy}>
                {busy ? 'Adding…' : added ? 'Added to cart ✓' : user ? 'Add to cart' : 'Log in to add'}
              </button>
            </div>
          )}

          {added && (
            <p className="detail__added">
              <Link to="/cart">View cart →</Link>
            </p>
          )}

          {!user && <p className="hint detail__hint">Your cart is saved to your account, so you need to log in first.</p>}
        </div>
      </div>
    </div>
  );
}
