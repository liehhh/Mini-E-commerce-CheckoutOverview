import type { Product } from '@mini-checkout/contracts';
import { asc, eq, inArray, sql } from 'drizzle-orm';
import { db, type Transaction } from '../db/client.ts';
import { products } from '../db/schema.ts';

export function listProducts(): Promise<Product[]> {
  return db.select().from(products).orderBy(asc(products.id));
}

export function findProductsByIds(ids: number[]): Promise<Product[]> {
  return db.select().from(products).where(inArray(products.id, ids));
}

// Holds the rows until the transaction ends. Every caller locks in id order, so
// two orders with the same products can never wait for each other in a circle.
export function lockProducts(
  tx: Transaction,
  ids: number[],
): Promise<Product[]> {
  return tx
    .select()
    .from(products)
    .where(inArray(products.id, ids))
    .orderBy(asc(products.id))
    .for('update');
}

export async function changeStock(tx: Transaction, id: number, change: number) {
  await tx
    .update(products)
    .set({ stock: sql`${products.stock} + ${change}` })
    .where(eq(products.id, id));
}
