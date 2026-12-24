import { useEffect, useState, type ReactNode } from 'react';
import {
  CheckoutContext,
  type Attempt,
  type Customer,
} from './checkout-context.ts';

// Lives above the pages, so visiting the cart does not lose an unanswered
// attempt. A new key for the same order could create a duplicate. Personal
// details stay in memory and are never written to browser storage.
export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer>({
    customerName: '',
    customerEmail: '',
  });
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const isWaiting = attempt !== null;

  // Reloading would lose the key, so ask first.
  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isWaiting]);

  return (
    <CheckoutContext value={{ customer, setCustomer, attempt, setAttempt }}>
      {children}
    </CheckoutContext>
  );
}
