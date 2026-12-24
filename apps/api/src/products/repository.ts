import type { Product } from '@mini-checkout/contracts';
import { asc, inArray } from 'drizzle-orm';
import { db } from '../db/client.ts';
import { products } from '../db/schema.ts';

export function listProducts(): Promise<Product[]> {
  return db.select().from(products).orderBy(asc(products.id));
}

export function findProductsByIds(ids: number[]): Promise<Product[]> {
  return db.select().from(products).where(inArray(products.id, ids));
}
