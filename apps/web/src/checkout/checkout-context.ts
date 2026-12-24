import type { CreateOrderRequest, Quote } from '@mini-checkout/contracts';
import { createContext, use } from 'react';

export interface Customer {
  customerName: string;
  customerEmail: string;
}

// One order sent to the API. A retry sends the same key and request again.
export interface Attempt {
  key: string;
  request: CreateOrderRequest;
  // What the customer saw when ordering. The cart may change afterwards.
  quote: Quote;
  // Unknown means that no clear answer came back, so the order may exist.
  status: 'sending' | 'unknown';
}

interface Checkout {
  customer: Customer;
  setCustomer: (customer: Customer) => void;
  // Null when no order is waiting for an answer.
  attempt: Attempt | null;
  setAttempt: (attempt: Attempt | null) => void;
}

export const CheckoutContext = createContext<Checkout | null>(null);

export function useCheckout() {
  const checkout = use(CheckoutContext);
  if (!checkout) {
    throw new Error('useCheckout must be used inside CheckoutProvider.');
  }
  return checkout;
}
