import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/formatPrice.js';
import QtyStepper from '../components/QtyStepper.jsx';
import Spinner from '../components/Spinner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import './CartPage.css';

const PLACEHOLDER = '/images/placeholder.svg';
const FREE_SHIPPING_CENTS = 5000;

export default function CartPage() {
  const { items, subtotalCents, itemCount, loading, busy, setQty, removeItem } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  if (loading) return <Spinner full />;

  async function guard(fn) {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }

  if (items.length === 0) {
    return (
      <div className="container page">
        <h1 className="page-title">Your cart</h1>
        <p className="page-subtitle">Saved to your account, not this browser.</p>
        <EmptyState
          title="Your cart is empty"
          message="Browse the shop and add something you like."
          action={
            <Link to="/" className="btn">
              Go to shop
            </Link>
          }
        />
      </div>
    );
  }

  const shippingCents = subtotalCents >= FREE_SHIPPING_CENTS ? 0 : 499;
  const remaining = FREE_SHIPPING_CENTS - subtotalCents;

  return (
    <div className="container page">
      <h1 className="page-title">Your cart</h1>
      <p className="page-subtitle">
        {itemCount} {itemCount === 1 ? 'item' : 'items'} — saved to your account, not this browser.
      </p>

      <ErrorBanner message={error} />

      <div className="cart">
        <ul className="cart__items stack">
          {items.map(({ product, qty, lineTotalCents }) => (
            <li key={product._id} className="cart-row card">
              <Link to={`/products/${product._id}`} className="cart-row__media">
                <img
                  src={product.image}
                  alt={product.name}
                  width="120"
                  height="90"
                  onError={(e) => {
                    if (e.currentTarget.src.endsWith(PLACEHOLDER)) return;
                    e.currentTarget.src = PLACEHOLDER;
                  }}
                />
              </Link>

              <div className="cart-row__info">
                <Link to={`/products/${product._id}`} className="cart-row__name">
                  {product.name}
                </Link>
                <span className="cart-row__unit">{formatPrice(product.priceCents)} each</span>
                {qty >= product.countInStock && (
                  <span className="badge badge--stock cart-row__max">Max stock reached</span>
                )}
              </div>

              <QtyStepper
                qty={qty}
                max={product.countInStock}
                disabled={busy}
                onChange={(n) => guard(() => setQty(product._id, n))}
              />

              <span className="cart-row__total">{formatPrice(lineTotalCents)}</span>

              <button
                type="button"
                className="btn btn--danger-text"
                disabled={busy}
                onClick={() => guard(() => removeItem(product._id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>

        <aside className="cart__summary card">
          <h2 className="cart__summary-title">Summary</h2>

          <div className="cart__line">
            <span>Subtotal</span>
            <span>{formatPrice(subtotalCents)}</span>
          </div>
          <div className="cart__line">
            <span>Shipping</span>
            <span>{shippingCents === 0 ? 'Free' : formatPrice(shippingCents)}</span>
          </div>

          {shippingCents > 0 && <p className="hint">Add {formatPrice(remaining)} more for free shipping.</p>}

          <div className="cart__line cart__line--total">
            <span>Total</span>
            <span>{formatPrice(subtotalCents + shippingCents)}</span>
          </div>

          <button
            type="button"
            className="btn btn--lg btn--block"
            disabled={busy}
            onClick={() => navigate('/checkout')}
          >
            Checkout
          </button>
          <p className="hint cart__note">Totals are recalculated on the server at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
