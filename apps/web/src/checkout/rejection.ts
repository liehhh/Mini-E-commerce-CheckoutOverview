import type { Quote } from '@mini-checkout/contracts';
import type { ApiError } from '../api.ts';
import { formatCents } from '../format.ts';

export interface Rejection {
  text: string;
  // True when the customer has to change the cart before ordering.
  isCartProblem: boolean;
}

// Explains why the API refused an order. The quote is the one that was ordered.
export function describeRejection(error: ApiError, quote: Quote): Rejection {
  if (error.code === 'PRICE_CHANGED') {
    for (const detail of error.details) {
      if ('currentTotalCents' in detail) {
        const oldTotal = formatCents(quote.totalCents);
        const newTotal = formatCents(detail.currentTotalCents);
        return {
          text: `The total changed from ${oldTotal} to ${newTotal}. Your order is not placed yet. Check the new total, then place your order again.`,
          isCartProblem: false,
        };
      }
    }
  }

  if (error.code === 'INSUFFICIENT_STOCK') {
    const problems = error.details.flatMap((detail) =>
      'available' in detail ? [detail] : [],
    );
    const products = problems.map(({ productId, available }) => {
      const line = quote.lines.find((l) => l.productId === productId);
      const name = line?.name ?? 'One product';
      return available === 0
        ? `${name} (sold out)`
        : `${name} (${available} left)`;
    });
    return {
      text: `Your order is not placed, because there is not enough stock: ${products.join(', ')}.`,
      isCartProblem: true,
    };
  }

  return {
    text: 'We could not place your order, and nothing was saved. Please try again in a moment.',
    isCartProblem: false,
  };
}
