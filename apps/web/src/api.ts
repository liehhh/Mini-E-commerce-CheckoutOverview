import {
  errorResponseSchema,
  orderSchema,
  productSchema,
  quoteSchema,
  type CreateOrderRequest,
  type ErrorDetail,
  type QuoteRequest,
} from '@mini-checkout/contracts';

const TIMEOUT_MS = 15_000;

// The API understood the request and refused it, so nothing was saved. Any other
// failure (network, timeout, 5xx, unreadable answer) leaves the result unknown.
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];

  constructor(status: number, code: string, details: ErrorDetail[]) {
    super(`The API answered ${status} ${code}`);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Checks every response against the shared contract, so the rest of the app can
// trust its types.
async function request<T>(
  path: string,
  schema: { parse: (body: unknown) => T },
  options?: RequestInit,
) {
  const response = await fetch(path, options);
  if (response.status >= 500) {
    throw new Error(`The API failed with status ${response.status}`);
  }

  const body: unknown = await response.json();
  if (!response.ok) {
    const { code, details } = errorResponseSchema.parse(body).error;
    throw new ApiError(response.status, code, details);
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

// Sending the same key and order again returns the first order, not a second one.
export function createOrder(key: string, order: CreateOrderRequest) {
  return request('/api/orders', orderSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(order),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

export function fetchOrder(id: string, signal: AbortSignal) {
  return request(`/api/orders/${encodeURIComponent(id)}`, orderSchema, {
    signal,
  });
}

export function cancelOrder(id: string) {
  return request(`/api/orders/${encodeURIComponent(id)}/cancel`, orderSchema, {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}
