import { createHash } from 'node:crypto';
import type {
  CartItem,
  CreateOrderRequest,
  OrderItem,
  Product,
  StockProblem,
} from '@mini-checkout/contracts';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import { db, type Transaction } from '../db/client.ts';
import { AppError } from '../errors.ts';
import { calculateLineTotal, calculateTotals } from '../pricing.ts';
import { changeStock, lockProducts } from '../products/repository.ts';
import {
  findOrderById,
  findOrderByKey,
  insertOrder,
  markCancelled,
} from './repository.ts';

function keyReusedError() {
  return new AppError(
    409,
    'IDEMPOTENCY_KEY_REUSED',
    'This idempotency key was already used for a different order.',
  );
}

function isDuplicateKeyError(error: unknown) {
  // Drizzle wraps the PostgreSQL error.
  return (
    error instanceof DrizzleQueryError &&
    error.cause instanceof DatabaseError &&
    error.cause.constraint === 'orders_idempotency_key_unique'
  );
}

// Expects sorted items, so the same cart in another order has the same hash.
function hashRequest(request: CreateOrderRequest) {
  const values = [
    request.customerName,
    request.customerEmail,
    request.items.map((item) => [item.productId, item.quantity]),
    request.expectedTotalCents,
  ];
  return createHash('sha256').update(JSON.stringify(values)).digest('hex');
}

// Copies the current name and price into order items, or reports every shortage.
function buildOrderItems(items: CartItem[], products: Product[]): OrderItem[] {
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );
  const orderItems: OrderItem[] = [];
  const problems: StockProblem[] = [];

  for (const { productId, quantity } of items) {
    const product = productsById.get(productId);
    if (!product || product.stock < quantity) {
      const available = product?.stock ?? 0;
      problems.push({ productId, requested: quantity, available });
      continue;
    }
    orderItems.push({
      productId,
      productName: product.name,
      unitPriceCents: product.priceCents,
      quantity,
      lineTotalCents: calculateLineTotal(product.priceCents, quantity),
    });
  }

  if (problems.length > 0) {
    throw new AppError(
      409,
      'INSUFFICIENT_STOCK',
      'Some items do not have enough stock.',
      problems,
    );
  }
  return orderItems;
}

async function createOrderInTransaction(
  tx: Transaction,
  idempotencyKey: string,
  request: CreateOrderRequest,
) {
  const items = request.items.toSorted((a, b) => a.productId - b.productId);
  const requestHash = hashRequest({ ...request, items });

  const products = await lockProducts(
    tx,
    items.map((item) => item.productId),
  );

  // Look for the key only after getting the lock. A retry for the last unit
  // waits there for the first attempt, then finds its order here instead of
  // reporting the product as sold out.
  const existing = await findOrderByKey(tx, idempotencyKey);
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw keyReusedError();
    }
    return { order: existing.order, created: false };
  }

  const orderItems = buildOrderItems(items, products);
  const totals = calculateTotals(orderItems.map((item) => item.lineTotalCents));
  if (totals.totalCents !== request.expectedTotalCents) {
    throw new AppError(
      409,
      'PRICE_CHANGED',
      'The total has changed. Review it before ordering.',
      [{ currentTotalCents: totals.totalCents }],
    );
  }

  const order = await insertOrder(
    tx,
    {
      customerName: request.customerName,
      customerEmail: request.customerEmail,
      ...totals,
      idempotencyKey,
      requestHash,
    },
    orderItems,
  );
  for (const { productId, quantity } of orderItems) {
    await changeStock(tx, productId, -quantity);
  }
  return { order, created: true };
}

// Any error rolls back the whole transaction, so a failed attempt saves nothing
// and its key can be used again.
export async function createOrder(
  idempotencyKey: string,
  request: CreateOrderRequest,
) {
  try {
    // READ COMMITTED gives each query a fresh view of the data. After waiting
    // for the lock, the key lookup must see an order that was just committed.
    // Stricter levels keep the view from before the wait, so they would fail.
    return await db.transaction(
      (tx) => createOrderInTransaction(tx, idempotencyKey, request),
      { isolationLevel: 'read committed' },
    );
  } catch (error) {
    // Two carts with no product in common do not wait for each other, so only
    // the unique constraint stops them sharing a key. Handle it out here, after
    // the rollback: PostgreSQL rejects more queries in a failed transaction.
    if (isDuplicateKeyError(error)) {
      throw keyReusedError();
    }
    throw error;
  }
}

function orderNotFoundError() {
  return new AppError(404, 'ORDER_NOT_FOUND', 'This order does not exist.');
}

export async function getOrder(id: string) {
  const order = await findOrderById(db, id);
  if (!order) {
    throw orderNotFoundError();
  }
  return order;
}

export async function cancelOrder(id: string) {
  return db.transaction(
    async (tx) => {
      // Of two simultaneous cancels, the second waits for this update and then
      // no longer finds a placed order, so stock is returned only once.
      const cancelled = await markCancelled(tx, id);
      const order = await findOrderById(tx, id);
      if (!order) {
        throw orderNotFoundError();
      }
      if (!cancelled) {
        throw new AppError(
          409,
          'ORDER_ALREADY_CANCELLED',
          'This order is already cancelled.',
        );
      }

      await lockProducts(
        tx,
        order.items.map((item) => item.productId),
      );
      for (const { productId, quantity } of order.items) {
        await changeStock(tx, productId, quantity);
      }
      return order;
    },
    { isolationLevel: 'read committed' },
  );
}
