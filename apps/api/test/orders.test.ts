import type { ErrorResponse, Order } from '@mini-checkout/contracts';
import { asc, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { createApp } from '../src/app.ts';
import { db, pool } from '../src/db/client.ts';
import { orderItems, orders, products } from '../src/db/schema.ts';
import { resetDatabase } from './reset.ts';

const app = createApp();

const LAMP = 1; // 5 units at 1500 cents
const STAND = 2; // 1 unit at 700 cents

beforeEach(async () => {
  await resetDatabase();
  await db.insert(products).values([
    {
      id: LAMP,
      name: 'Lamp',
      description: 'A lamp.',
      imageUrl: '/products/lamp.svg',
      priceCents: 1500,
      stock: 5,
    },
    {
      id: STAND,
      name: 'Stand',
      description: 'A stand.',
      imageUrl: '/products/stand.svg',
      priceCents: 700,
      stock: 1,
    },
  ]);
});

afterAll(() => pool.end());

function postOrder(
  items: { productId: number; quantity: number }[],
  expectedTotalCents: number,
  key: string = randomUUID(),
) {
  return request(app).post('/api/orders').set('Idempotency-Key', key).send({
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    items,
    expectedTotalCents,
  });
}

function errorOf(response: request.Response) {
  return (response.body as ErrorResponse).error;
}

// Stock of the lamp, then the stand.
async function readStocks() {
  const rows = await db
    .select({ stock: products.stock })
    .from(products)
    .orderBy(asc(products.id));
  return rows.map((row) => row.stock);
}

async function expectNothingSaved() {
  expect(await db.$count(orders)).toBe(0);
  expect(await db.$count(orderItems)).toBe(0);
  expect(await readStocks()).toEqual([5, 1]);
}

test('rejects a wrong expected total and saves nothing', async () => {
  const response = await postOrder([{ productId: LAMP, quantity: 1 }], 1);

  expect(response.status).toBe(409);
  expect(errorOf(response)).toMatchObject({
    code: 'PRICE_CHANGED',
    details: [{ currentTotalCents: 2000 }],
  });
  await expectNothingSaved();
});

test('rejects the whole order when one item is short', async () => {
  const response = await postOrder(
    [
      { productId: LAMP, quantity: 1 },
      { productId: STAND, quantity: 2 },
    ],
    3400,
  );

  expect(response.status).toBe(409);
  expect(errorOf(response)).toMatchObject({
    code: 'INSUFFICIENT_STOCK',
    details: [{ productId: STAND, requested: 2, available: 1 }],
  });
  await expectNothingSaved();
});

test('never oversells when 20 orders compete for 5 units', async () => {
  const responses = await Promise.all(
    Array.from({ length: 20 }, () =>
      postOrder([{ productId: LAMP, quantity: 1 }], 2000),
    ),
  );

  const statuses = responses.map((response) => response.status);
  expect(statuses.filter((status) => status === 201)).toHaveLength(5);
  expect(statuses.filter((status) => status === 409)).toHaveLength(15);
  expect(await db.$count(orders)).toBe(5);
  expect(await readStocks()).toEqual([0, 1]);
});

test('saves one order when the last unit is requested twice at once', async () => {
  const key = randomUUID();
  const cart = [{ productId: STAND, quantity: 1 }];
  const responses = await Promise.all([
    postOrder(cart, 1200, key),
    postOrder(cart, 1200, key),
  ]);

  const statuses = responses.map((response) => response.status);
  expect(statuses.sort()).toEqual([200, 201]);
  const [first, second] = responses.map((response) => response.body as Order);
  expect(first?.id).toBe(second?.id);
  expect(await db.$count(orders)).toBe(1);
  expect(await readStocks()).toEqual([5, 0]);
});

test('rejects a reused key with a different cart', async () => {
  const key = randomUUID();
  const first = await postOrder([{ productId: LAMP, quantity: 1 }], 2000, key);
  const second = await postOrder([{ productId: LAMP, quantity: 2 }], 3500, key);

  expect(first.status).toBe(201);
  expect(second.status).toBe(409);
  expect(errorOf(second).code).toBe('IDEMPOTENCY_KEY_REUSED');
  expect(await db.$count(orders)).toBe(1);
  expect(await readStocks()).toEqual([4, 1]);
});

test('keeps the name and price of a saved order', async () => {
  const created = await postOrder([{ productId: LAMP, quantity: 2 }], 3500);
  expect(created.status).toBe(201);
  const order = created.body as Order;

  await db
    .update(products)
    .set({ name: 'New Lamp', priceCents: 9900 })
    .where(eq(products.id, LAMP));

  const saved = await request(app).get(`/api/orders/${order.id}`);
  expect(saved.status).toBe(200);
  expect(saved.body).toEqual(order);
  expect(order.items).toEqual([
    {
      productId: LAMP,
      productName: 'Lamp',
      unitPriceCents: 1500,
      quantity: 2,
      lineTotalCents: 3000,
    },
  ]);
});

test('returns stock once when an order is cancelled twice at once', async () => {
  const created = await postOrder([{ productId: LAMP, quantity: 2 }], 3500);
  expect(created.status).toBe(201);
  expect(await readStocks()).toEqual([3, 1]);

  const { id } = created.body as Order;
  const responses = await Promise.all([
    request(app).post(`/api/orders/${id}/cancel`),
    request(app).post(`/api/orders/${id}/cancel`),
  ]);

  const statuses = responses.map((response) => response.status);
  expect(statuses.sort()).toEqual([200, 409]);
  const rejected = responses.find((response) => response.status === 409);
  expect(rejected && errorOf(rejected).code).toBe('ORDER_ALREADY_CANCELLED');
  expect(await readStocks()).toEqual([5, 1]);
});
