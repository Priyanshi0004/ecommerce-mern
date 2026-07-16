import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import './Navbar.css';

export default function Navbar() {
  const { user, logout, loading } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand">
          Nova
        </Link>

        <nav className="navbar__links">
          <NavLink to="/" end className="navbar__link">
            Shop
          </NavLink>
          {user && (
            <NavLink to="/orders" className="navbar__link">
              Orders
            </NavLink>
          )}
        </nav>

        <div className="navbar__actions">
          {/* The cart lives server-side per user, so there is nothing to show
              until we know who the user is. */}
          {user && (
            <Link to="/cart" className="navbar__cart">
              Cart
              {itemCount > 0 && <span className="navbar__badge">{itemCount}</span>}
            </Link>
          )}

          {loading ? (
            <span className="navbar__user navbar__user--loading" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="navbar__user" title={user.email}>
                {user.name}
              </span>
              <button type="button" className="btn btn--ghost" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost">
                Log in
              </Link>
              <Link to="/register" className="btn">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
