import type { ErrorResponse, Quote } from '@mini-checkout/contracts';
import request from 'supertest';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createApp } from '../src/app.ts';
import { db, pool } from '../src/db/client.ts';
import { products } from '../src/db/schema.ts';
import { resetDatabase } from './reset.ts';

const app = createApp();

beforeAll(async () => {
  await resetDatabase();
  await db.insert(products).values([
    {
      id: 1,
      name: 'Lamp',
      description: 'A lamp.',
      imageUrl: '/products/lamp.svg',
      priceCents: 1500,
      stock: 10,
    },
    {
      id: 2,
      name: 'Stand',
      description: 'A stand.',
      imageUrl: '/products/stand.svg',
      priceCents: 700,
      stock: 1,
    },
  ]);
});

afterAll(() => pool.end());

test('quotes a valid line, a short-stock line and an unknown product', async () => {
  const response = await request(app)
    .post('/api/cart/quote')
    .send({
      items: [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 2 },
        { productId: 999, quantity: 1 },
      ],
    });

  expect(response.status).toBe(200);
  expect(response.body).toEqual({
    lines: [
      {
        productId: 1,
        name: 'Lamp',
        imageUrl: '/products/lamp.svg',
        unitPriceCents: 1500,
        quantity: 2,
        lineTotalCents: 3000,
        stock: 10,
        issue: null,
      },
      {
        productId: 2,
        name: 'Stand',
        imageUrl: '/products/stand.svg',
        unitPriceCents: 700,
        quantity: 2,
        lineTotalCents: 1400,
        stock: 1,
        issue: 'INSUFFICIENT_STOCK',
      },
    ],
    unavailableProductIds: [999],
    subtotalCents: 4400,
    shippingCents: 500,
    totalCents: 4900,
    canCheckout: false,
  } satisfies Quote);
});

const tooManyLines = Array.from({ length: 51 }, (_, index) => ({
  productId: index + 1,
  quantity: 1,
}));

test.each([
  ['an empty cart', []],
  [
    'duplicate products',
    [
      { productId: 1, quantity: 1 },
      { productId: 1, quantity: 2 },
    ],
  ],
  ['more than 50 lines', tooManyLines],
  ['a quantity of zero', [{ productId: 1, quantity: 0 }]],
  ['a quantity above 99', [{ productId: 1, quantity: 100 }]],
  ['a fractional quantity', [{ productId: 1, quantity: 1.5 }]],
  ['a product ID below 1', [{ productId: 0, quantity: 1 }]],
  [
    'a product ID above the integer limit',
    [{ productId: 2147483648, quantity: 1 }],
  ],
])('rejects %s', async (_case, items) => {
  const response = await request(app).post('/api/cart/quote').send({ items });

  expect(response.status).toBe(400);
  expect((response.body as ErrorResponse).error.code).toBe('VALIDATION_ERROR');
});
