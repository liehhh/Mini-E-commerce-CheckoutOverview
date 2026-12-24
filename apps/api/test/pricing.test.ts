import { expect, test } from 'vitest';
import { calculateTotals } from '../src/pricing.ts';

test('shipping costs 500 cents at 4999 and is free from 5000', () => {
  expect(calculateTotals([4999])).toEqual({
    subtotalCents: 4999,
    shippingCents: 500,
    totalCents: 5499,
  });
  expect(calculateTotals([5000])).toEqual({
    subtotalCents: 5000,
    shippingCents: 0,
    totalCents: 5000,
  });
});
