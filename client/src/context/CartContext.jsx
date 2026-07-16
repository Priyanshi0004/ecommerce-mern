import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getCartApi, addItemApi, updateQtyApi, removeItemApi, clearCartApi } from '../api/cart.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

const EMPTY = { items: [], subtotalCents: 0, itemCount: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      // Never leave the previous user's cart in memory after logout.
      setCart(EMPTY);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    getCartApi({ signal: controller.signal })
      .then((data) => setCart(data.cart))
      .catch(() => {
        if (!controller.signal.aborted) setCart(EMPTY);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user]);

  /**
   * No optimistic updates. Every mutation returns the full canonical cart view,
   * so we just replace state with it and disable the button while in flight.
   * Optimistic updates need rollback plus a reconciliation story, which is
   * exactly where cart bugs live.
   */
  const run = useCallback(async (fn) => {
    setBusy(true);
    try {
      const { cart } = await fn();
      setCart(cart);
      return cart;
    } finally {
      setBusy(false);
    }
  }, []);

  const addItem = useCallback((productId, qty = 1) => run(() => addItemApi(productId, qty)), [run]);
  const setQty = useCallback((productId, qty) => run(() => updateQtyApi(productId, qty)), [run]);
  const removeItem = useCallback((productId) => run(() => removeItemApi(productId)), [run]);
  const clear = useCallback(() => run(() => clearCartApi()), [run]);

  return (
    <CartContext.Provider
      value={{
        cart,
        items: cart.items,
        itemCount: cart.itemCount,
        subtotalCents: cart.subtotalCents,
        loading,
        busy,
        addItem,
        setQty,
        removeItem,
        clear,
        setCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
