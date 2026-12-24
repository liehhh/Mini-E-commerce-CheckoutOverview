import { z } from 'zod';

// The largest value PostgreSQL's integer type can hold.
const MAX_PRODUCT_ID = 2_147_483_647;

export const productIdSchema = z.int().min(1).max(MAX_PRODUCT_ID);

export const productSchema = z.object({
  id: productIdSchema,
  name: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  priceCents: z.int().nonnegative(),
  stock: z.int().nonnegative(),
});

export type Product = z.infer<typeof productSchema>;
