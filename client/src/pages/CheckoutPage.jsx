import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { createOrderApi } from '../api/orders.js';
import { getCartApi } from '../api/cart.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice } from '../utils/formatPrice.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Spinner from '../components/Spinner.jsx';
import './CheckoutPage.css';

const FREE_SHIPPING_CENTS = 5000;

const EMPTY_ADDRESS = {
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

export default function CheckoutPage() {
  const { items, subtotalCents, loading, setCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [address, setAddress] = useState({ ...EMPTY_ADDRESS, fullName: user?.name ?? '' });
  const [error, setError] = useState(null);
  const [details, setDetails] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  // Checkout empties the cart, which would otherwise trip the empty-cart guard
  // below and bounce us to /cart before the success page can render.
  const [placed, setPlaced] = useState(false);

  if (loading) return <Spinner full />;
  if (items.length === 0 && !placed) return <Navigate to="/cart" replace />;

  const set = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));
  const shippingCents = subtotalCents >= FREE_SHIPPING_CENTS ? 0 : 499;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setDetails(null);
    setSubmitting(true);
    try {
      const { order } = await createOrderApi(address);
      setPlaced(true); // must precede setCart — see the guard above
      // The server empties the cart inside the checkout transaction; refresh our
      // copy from it rather than assuming.
      const { cart } = await getCartApi();
      setCart(cart);
      navigate(`/order-success/${order._id}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setDetails(err.details);
      // A stock conflict means our cart view is stale — resync so the user sees why.
      if (err.status === 409) {
        try {
          const { cart } = await getCartApi();
          setCart(cart);
        } catch {
          /* keep the original error visible */
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page">
      <h1 className="page-title">Checkout</h1>
      <p className="page-subtitle">Shipping details for your order.</p>

      <ErrorBanner message={error} details={details} />

      <form className="checkout" onSubmit={handleSubmit} noValidate>
        <div className="checkout__form card">
          <div className="field">
            <label className="label" htmlFor="fullName">
              Full name
            </label>
            <input id="fullName" className="input" required value={address.fullName} onChange={set('fullName')} />
          </div>

          <div className="field">
            <label className="label" htmlFor="line1">
              Address line 1
            </label>
            <input id="line1" className="input" required value={address.line1} onChange={set('line1')} />
          </div>

          <div className="field">
            <label className="label" htmlFor="line2">
              Address line 2 <span className="hint">(optional)</span>
            </label>
            <input id="line2" className="input" value={address.line2} onChange={set('line2')} />
          </div>

          <div className="checkout__row">
            <div className="field">
              <label className="label" htmlFor="city">
                City
              </label>
              <input id="city" className="input" required value={address.city} onChange={set('city')} />
            </div>
            <div className="field">
              <label className="label" htmlFor="state">
                State
              </label>
              <input id="state" className="input" required value={address.state} onChange={set('state')} />
            </div>
          </div>

          <div className="checkout__row">
            <div className="field">
              <label className="label" htmlFor="postalCode">
                Postal code
              </label>
              <input id="postalCode" className="input" required value={address.postalCode} onChange={set('postalCode')} />
            </div>
            <div className="field">
              <label className="label" htmlFor="country">
                Country
              </label>
              <input id="country" className="input" required value={address.country} onChange={set('country')} />
            </div>
          </div>
        </div>

        <aside className="checkout__summary card">
          <h2 className="checkout__summary-title">Order summary</h2>

          <ul className="checkout__items">
            {items.map(({ product, qty, lineTotalCents }) => (
              <li key={product._id}>
                <span className="checkout__item-name">
                  {product.name} <span className="checkout__item-qty">× {qty}</span>
                </span>
                <span>{formatPrice(lineTotalCents)}</span>
              </li>
            ))}
          </ul>

          <div className="checkout__line">
            <span>Subtotal</span>
            <span>{formatPrice(subtotalCents)}</span>
          </div>
          <div className="checkout__line">
            <span>Shipping</span>
            <span>{shippingCents === 0 ? 'Free' : formatPrice(shippingCents)}</span>
          </div>
          <div className="checkout__line checkout__line--total">
            <span>Total</span>
            <span>{formatPrice(subtotalCents + shippingCents)}</span>
          </div>

          <button type="submit" className="btn btn--lg btn--block" disabled={submitting}>
            {submitting ? 'Placing order…' : 'Place order'}
          </button>
          {/* Honest label: there is no payment step, and pretending otherwise
              would be the one dishonest thing in the project. */}
          <p className="hint checkout__note">Demo project — no payment is taken.</p>
        </aside>
      </form>
    </div>
  );
}
