import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listOrdersApi } from '../api/orders.js';
import { formatPrice } from '../utils/formatPrice.js';
import Spinner from '../components/Spinner.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import './OrdersPage.css';

const dateFmt = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    listOrdersApi({ signal: controller.signal })
      .then((d) => setOrders(d.orders))
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  if (loading) return <Spinner full />;

  return (
    <div className="container page">
      <h1 className="page-title">Your orders</h1>
      <p className="page-subtitle">Prices shown are what you paid at the time of purchase.</p>

      <ErrorBanner message={error} />

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          message="When you place an order it will show up here."
          action={
            <Link to="/" className="btn">
              Go to shop
            </Link>
          }
        />
      ) : (
        <ul className="orders stack">
          {orders.map((o) => (
            <li key={o._id} className="order card">
              <header className="order__head">
                <div>
                  <span className="order__ref">#{o._id.slice(-8)}</span>
                  <span className="order__date">{dateFmt.format(new Date(o.createdAt))}</span>
                </div>
                <div className="order__head-right">
                  <span className="badge badge--ok">{o.status}</span>
                  <span className="order__total">{formatPrice(o.totalCents)}</span>
                </div>
              </header>

              <ul className="order__items">
                {o.items.map((i) => (
                  <li key={i.product}>
                    <Link to={`/products/${i.product}`} className="order__item-name">
                      {i.name}
                    </Link>
                    <span className="order__item-meta">
                      {formatPrice(i.priceCents)} × {i.qty} = {formatPrice(i.lineTotalCents)}
                    </span>
                  </li>
                ))}
              </ul>

              <footer className="order__foot">
                Shipped to {o.shippingAddress.fullName}, {o.shippingAddress.city} {o.shippingAddress.postalCode}
              </footer>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
