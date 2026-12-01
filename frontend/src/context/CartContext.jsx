import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

const MAX_PER_ITEM = 1000;
const limitFor = (stock) => Math.min(stock, MAX_PER_ITEM);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  const addItem = (product) =>
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: Math.min(i.quantity + 1, limitFor(product.stock_quantity)) }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          price: product.price,
          stock: product.stock_quantity,
          quantity: 1,
        },
      ];
    });

  const setQuantity = (productId, quantity) =>
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.max(1, Math.min(Number(quantity) || 1, limitFor(i.stock))) }
          : i
      )
    );

  const removeItem = (productId) =>
    setItems((prev) => prev.filter((i) => i.productId !== productId));

  const clear = () => setItems([]);

  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  // For display only. The server recalculates the real total.
  const totalCents = items.reduce(
    (sum, i) => sum + Math.round(Number(i.price) * 100) * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{ items, addItem, setQuantity, removeItem, clear, count, total: totalCents / 100 }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);