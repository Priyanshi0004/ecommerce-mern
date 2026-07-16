import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/formatPrice.js';
import './ProductCard.css';

const PLACEHOLDER = '/images/placeholder.svg';

export default function ProductCard({ product }) {
  const out = product.countInStock === 0;
  const low = !out && product.countInStock <= 3;

  return (
    <Link to={`/products/${product._id}`} className="product-card card">
      <div className="product-card__media">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width="600"
          height="450"
          // A missing file renders a broken-image icon otherwise.
          onError={(e) => {
            if (e.currentTarget.src.endsWith(PLACEHOLDER)) return;
            e.currentTarget.src = PLACEHOLDER;
          }}
        />
        {out && <span className="badge badge--out product-card__flag">Out of stock</span>}
        {low && <span className="badge badge--stock product-card__flag">Only {product.countInStock} left</span>}
      </div>
      <div className="product-card__body">
        <span className="product-card__category">{product.category}</span>
        <h3 className="product-card__name">{product.name}</h3>
        <span className="product-card__price">{formatPrice(product.priceCents)}</span>
      </div>
    </Link>
  );
}
