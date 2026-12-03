import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const storageKey = (userId) => (userId ? `stockflow_cart_${userId}` : null);

const read = (key) => {
  if (!key) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(parsed)) return [];
    // Drop anything malformed so a bad value can never crash the page
    return parsed.filter(
      (i) => i && Number.isInteger(i.productId) && Number(i.quantity) > 0
    );
  } catch {
    return [];
  }
};

const write = (key, items) => {
  if (!key) return;
  try {
    if (items.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // storage full or blocked: the cart still works for this session
  }
};

const clampQuantity = (value, stock) => {
  const qty = Math.floor(Number(value));
  if (!Number.isFinite(qty) || qty < 1) return 1;
  return stock != null ? Math.min(qty, Math.max(Number(stock), 1)) : qty;
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const key = storageKey(user?.id);

  // The cart is tied to the user. When the user changes (login / logout),
  // the matching cart is loaded in the same render, so one user's items
  // are never written into another user's storage.
  const [state, setState] = useState(() => ({ key, items: read(key) }));
  let current = state;
  if (state.key !== key) {
    current = { key, items: read(key) };
    setState(current);
  }
  const items = current.items;

  useEffect(() => {
    write(key, items);
  }, [key, items]);

  const update = useCallback((fn) => {
    setState((s) => ({ ...s, items: fn(s.items) }));
  }, []);

  const addItem = useCallback(
    (product, quantity = 1) =>
      update((list) => {
        const stock = product.stock_quantity;
        const existing = list.find((i) => i.productId === product.id);

        if (existing) {
          return list.map((i) =>
            i.productId === product.id
              ? { ...i, stock, price: product.price, quantity: clampQuantity(i.quantity + quantity, stock) }
              : i
          );
        }

        return [
          ...list,
          {
            productId: product.id,
            name: product.name,
            sku: product.sku,
            price: product.price,
            stock,
            image_url: product.image_url ?? null,
            quantity: clampQuantity(quantity, stock),
          },
        ];
      }),
    [update]
  );

  const setQuantity = useCallback(
    (productId, value) =>
      update((list) =>
        list.map((i) =>
          i.productId === productId ? { ...i, quantity: clampQuantity(value, i.stock) } : i
        )
      ),
    [update]
  );

  const removeItem = useCallback(
    (productId) => update((list) => list.filter((i) => i.productId !== productId)),
    [update]
  );

  const clear = useCallback(() => update(() => []), [update]);

  const value = useMemo(() => {
    const total = items.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0);
    const itemCount = items.reduce((sum, i) => sum + Number(i.quantity), 0);
    return { items, addItem, setQuantity, removeItem, clear, total, itemCount };
  }, [items, addItem, setQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}