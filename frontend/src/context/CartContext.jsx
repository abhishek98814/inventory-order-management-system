import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { addCartItem, clearCart, getCart, removeCartItem, updateCartItem } from '../api/cart';
import { getErrorMessage } from '../api/axios';

const CartContext = createContext(null);

const EMPTY = [];
const DEBOUNCE_MS = 400;

const clampQuantity = (value, stock) => {
  const qty = Math.floor(Number(value));
  if (!Number.isFinite(qty) || qty < 1) return 1;
  return stock != null ? Math.min(qty, Math.max(Number(stock), 1)) : qty;
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const userId = user?.id;
  const enabled = user?.role === 'customer';
  const queryKey = useMemo(() => ['cart', userId], [userId]);
  const timers = useRef(new Map()); // productId -> pending quantity sync

  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: getCart,
    enabled,
  });

  const items = data?.items ?? EMPTY;

  // Drop any pending syncs when the user changes or the provider unmounts
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((t) => clearTimeout(t));
      pending.clear();
    };
  }, [userId]);

  const setItems = useCallback(
    (fn) => queryClient.setQueryData(queryKey, (old) => ({ items: fn(old?.items ?? []) })),
    [queryClient, queryKey]
  );

  const resync = useCallback(
    (err) => {
      toast.error(getErrorMessage(err, 'Could not update your cart'));
      queryClient.invalidateQueries({ queryKey });
    },
    [queryClient, queryKey]
  );

  // The server returns the final cart (stock limits applied), so use its answer.
  // Throws on failure so the caller can show the message.
  const addItem = useCallback(
    async (product, quantity = 1) => {
      const result = await addCartItem(product.id, quantity);
      queryClient.setQueryData(queryKey, result);
    },
    [queryClient, queryKey]
  );

  const setQuantity = useCallback(
    (productId, value) => {
      // Update the screen immediately
      setItems((list) =>
        list.map((i) =>
          i.productId === productId ? { ...i, quantity: clampQuantity(value, i.stock) } : i
        )
      );

      // Send it to the server once the user stops typing
      clearTimeout(timers.current.get(productId));
      timers.current.set(
        productId,
        setTimeout(() => {
          timers.current.delete(productId);
          const current = queryClient
            .getQueryData(queryKey)
            ?.items.find((i) => i.productId === productId);
          if (!current) return;
          updateCartItem(productId, current.quantity).catch(resync);
        }, DEBOUNCE_MS)
      );
    },
    [queryClient, queryKey, setItems, resync]
  );

  const removeItem = useCallback(
    (productId) => {
      clearTimeout(timers.current.get(productId));
      timers.current.delete(productId);
      setItems((list) => list.filter((i) => i.productId !== productId));
      removeCartItem(productId).catch(resync);
    },
    [setItems, resync]
  );

  const clear = useCallback(() => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
    setItems(() => []);
    clearCart().catch(resync);
  }, [setItems, resync]);

  const value = useMemo(() => {
    const total = items.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0);
    const itemCount = items.reduce((sum, i) => sum + Number(i.quantity), 0);
    return { items, isLoading, addItem, setQuantity, removeItem, clear, total, itemCount };
  }, [items, isLoading, addItem, setQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}