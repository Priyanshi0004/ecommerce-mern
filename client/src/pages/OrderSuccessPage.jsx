import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrderApi } from '../api/orders.js';
import { formatPrice } from '../utils/formatPrice.js';
import Spinner from '../components/Spinner.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import './OrderSuccessPage.css';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getOrderApi(id, { signal: controller.signal })
      .then((d) => setOrder(d.order))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  if (loading) return <Spinner full />;

  if (error) {
    return (
      <div className="container page">
        <ErrorBanner message={error} />
        <Link to="/orders" className="btn btn--secondary">
          View your orders
        </Link>
      </div>
    );
  }

  return (
    <div className="container page success">
      <div className="success__card card">
        <div className="success__check" aria-hidden="true">
          ✓
        </div>
        <h1 className="success__title">Order placed</h1>
        <p className="success__subtitle">
          Thanks, {order.shippingAddress.fullName}. Your order reference is <code>{order._id}</code>.
        </p>

        <ul className="success__items">
          {order.items.map((i) => (
            <li key={i.product}>
              <span>
                {i.name} <span className="success__qty">× {i.qty}</span>
              </span>
              <span>{formatPrice(i.lineTotalCents)}</span>
            </li>
          ))}
        </ul>

        <div className="success__total">
          <span>Total paid</span>
          <span>{formatPrice(order.totalCents)}</span>
        </div>

        <div className="success__actions">
          <Link to="/orders" className="btn">
            View your orders
          </Link>
          <Link to="/" className="btn btn--secondary">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
