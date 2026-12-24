import { z } from 'zod';
import { productIdSchema } from './product.ts';

export const MAX_CART_LINES = 50;
export const MAX_QUANTITY = 99;

export const cartItemSchema = z.strictObject({
  productId: productIdSchema,
  quantity: z.int().min(1).max(MAX_QUANTITY),
});

export const cartItemsSchema = z
  .array(cartItemSchema)
  .min(1)
  .max(MAX_CART_LINES)
  .refine(
    (items) =>
      new Set(items.map((item) => item.productId)).size === items.length,
    'Each product can appear only once',
  );

export const quoteRequestSchema = z.object({ items: cartItemsSchema });

export const quoteLineSchema = z.object({
  productId: productIdSchema,
  name: z.string(),
  imageUrl: z.string(),
  unitPriceCents: z.int().nonnegative(),
  quantity: z.int().positive(),
  lineTotalCents: z.int().nonnegative(),
  stock: z.int().nonnegative(),
  issue: z.enum(['OUT_OF_STOCK', 'INSUFFICIENT_STOCK']).nullable(),
});

export const quoteSchema = z.object({
  lines: z.array(quoteLineSchema),
  // Requested products that do not exist, so the browser can drop them.
  unavailableProductIds: z.array(productIdSchema),
  subtotalCents: z.int().nonnegative(),
  shippingCents: z.int().nonnegative(),
  totalCents: z.int().nonnegative(),
  canCheckout: z.boolean(),
});

export type CartItem = z.infer<typeof cartItemSchema>;
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;
export type QuoteLine = z.infer<typeof quoteLineSchema>;
export type Quote = z.infer<typeof quoteSchema>;
