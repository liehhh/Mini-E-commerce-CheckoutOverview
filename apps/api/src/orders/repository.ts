import type { Order, OrderItem } from '@mini-checkout/contracts';
import { asc, eq } from 'drizzle-orm';
import type { Reader, Transaction } from '../db/client.ts';
import { orderItems, orders } from '../db/schema.ts';

type OrderRow = typeof orders.$inferSelect;
type NewOrder = typeof orders.$inferInsert;

const itemColumns = {
  productId: orderItems.productId,
  productName: orderItems.productName,
  unitPriceCents: orderItems.unitPriceCents,
  quantity: orderItems.quantity,
  lineTotalCents: orderItems.lineTotalCents,
};

// Lists every field, so the idempotency key and request hash never get out.
function toOrder(row: OrderRow, items: OrderItem[]): Order {
  return {
    id: row.id,
    status: row.status,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    items,
    subtotalCents: row.subtotalCents,
    shippingCents: row.shippingCents,
    totalCents: row.totalCents,
    createdAt: row.createdAt.toISOString(),
  };
}

function findItems(reader: Reader, orderId: string): Promise<OrderItem[]> {
  return reader
    .select(itemColumns)
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.productId));
}

export async function findOrderById(reader: Reader, id: string) {
  const [row] = await reader.select().from(orders).where(eq(orders.id, id));
  return row && toOrder(row, await findItems(reader, row.id));
}

export async function findOrderByKey(tx: Transaction, idempotencyKey: string) {
  const [row] = await tx
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, idempotencyKey));
  return (
    row && {
      requestHash: row.requestHash,
      order: toOrder(row, await findItems(tx, row.id)),
    }
  );
}

export async function insertOrder(
  tx: Transaction,
  newOrder: NewOrder,
  items: OrderItem[],
) {
  const [row] = await tx.insert(orders).values(newOrder).returning();
  if (!row) {
    throw new Error('The database did not return the new order.');
  }
  await tx
    .insert(orderItems)
    .values(items.map((item) => ({ ...item, orderId: row.id })));
  return toOrder(row, items);
}
