import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { CartContext } from './cart-context.ts';
import { loadCart, saveCart, STORAGE_KEY } from './storage.ts';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(loadCart);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => saveCart(items), [items]);

  // Browsers send this event only to the other open tabs.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) {
        setItems(loadCart());
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setItems((current) =>
      current.some((item) => item.productId === productId)
        ? current.map((item) =>
            item.productId === productId ? { productId, quantity } : item,
          )
        : [...current, { productId, quantity }],
    );
  }, []);

  const removeItems = useCallback((productIds: number[]) => {
    setItems((current) =>
      current.filter((item) => !productIds.includes(item.productId)),
    );
  }, []);

  return (
    <CartContext
      value={{ items, setQuantity, removeItems, announce: setAnnouncement }}
    >
      {children}
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </CartContext>
  );
}
