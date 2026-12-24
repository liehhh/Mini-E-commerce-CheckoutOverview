import { cartItemsSchema, type CartItem } from '@mini-checkout/contracts';

export const STORAGE_KEY = 'cart';

// Anyone can edit local storage, so check it. Damaged data means an empty cart.
export function loadCart(): CartItem[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    return cartItemsSchema.safeParse(stored).data ?? [];
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage is full or blocked. The cart still works until the page closes.
  }
}
