import type { CartItem } from '@mini-checkout/contracts';
import { createContext, use } from 'react';

interface Cart {
  items: CartItem[];
  // Adds the product if it is not in the cart yet.
  setQuantity: (productId: number, quantity: number) => void;
  removeItems: (productIds: number[]) => void;
  // For products the shop no longer has. Sets the notice.
  removeUnavailable: (productIds: number[]) => void;
  // Explains a change the customer did not make. Empty when there is none.
  notice: string;
  // Tells screen readers what changed.
  announce: (message: string) => void;
}

export const CartContext = createContext<Cart | null>(null);

export function useCart() {
  const cart = use(CartContext);
  if (!cart) {
    throw new Error('useCart must be used inside CartProvider.');
  }
  return cart;
}
