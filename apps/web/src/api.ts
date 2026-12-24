import {
  errorResponseSchema,
  productSchema,
  quoteSchema,
  type QuoteRequest,
} from '@mini-checkout/contracts';

// Checks every response against the shared contract, so the rest of the app can
// trust its types.
async function request<T>(
  path: string,
  schema: { parse: (body: unknown) => T },
  options?: RequestInit,
) {
  const response = await fetch(path, options);
  const body: unknown = await response.json();

  if (!response.ok) {
    throw new Error(errorResponseSchema.parse(body).error.message);
  }
  return schema.parse(body);
}

export function fetchProducts(signal: AbortSignal) {
  return request('/api/products', productSchema.array(), { signal });
}

export function fetchQuote(items: QuoteRequest['items'], signal: AbortSignal) {
  return request('/api/cart/quote', quoteSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items } satisfies QuoteRequest),
    signal,
  });
}
