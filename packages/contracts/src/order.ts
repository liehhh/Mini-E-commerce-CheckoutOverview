import { z } from 'zod';
import { productIdSchema } from './product.ts';
import { cartItemsSchema } from './quote.ts';

// Unknown fields are rejected, so a client can never send a price.
export const createOrderRequestSchema = z.strictObject({
  customerName: z
    .string()
    .trim()
    .min(1)
    .max(100)
    // PostgreSQL cannot store a null character, and a name needs no others.
    .regex(/^\P{Cc}*$/u, 'Control characters are not allowed'),
  // Trim first, because spaces around an address would fail the format check.
  customerEmail: z.string().trim().max(254).pipe(z.email()),
  items: cartItemsSchema,
  // The total the customer saw. Only compared with the real one, never saved.
  expectedTotalCents: z.int().nonnegative(),
});

export const orderItemSchema = z.object({
  productId: productIdSchema,
  productName: z.string(),
  unitPriceCents: z.int().nonnegative(),
  quantity: z.int().positive(),
  lineTotalCents: z.int().nonnegative(),
});

export const orderSchema = z.object({
  id: z.uuid(),
  status: z.enum(['placed', 'cancelled']),
  customerName: z.string(),
  customerEmail: z.string(),
  items: z.array(orderItemSchema),
  subtotalCents: z.int().nonnegative(),
  shippingCents: z.int().nonnegative(),
  totalCents: z.int().nonnegative(),
  createdAt: z.iso.datetime(),
});

export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;
