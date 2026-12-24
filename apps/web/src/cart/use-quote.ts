import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchQuote } from '../api.ts';
import { useCart } from './cart-context.ts';

// Prices the current cart, and drops products the shop no longer has.
export function useQuote() {
  const { items, removeUnavailable } = useCart();
  const quote = useQuery({
    // A changed cart is a new query, so an old answer never replaces a newer one.
    queryKey: ['quote', items],
    queryFn: ({ signal }) => fetchQuote(items, signal),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  });

  const unavailableIds = quote.data?.unavailableProductIds;
  useEffect(() => {
    if (unavailableIds?.length) {
      removeUnavailable(unavailableIds);
    }
  }, [unavailableIds, removeUnavailable]);

  return quote;
}
