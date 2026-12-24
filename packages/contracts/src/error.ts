import { z } from 'zod';
import { productIdSchema } from './product.ts';

// A request field that is wrong.
export const fieldProblemSchema = z.object({
  path: z.string(),
  message: z.string(),
});

// Sent with INSUFFICIENT_STOCK. An unknown product has 0 available.
export const stockProblemSchema = z.object({
  productId: productIdSchema,
  requested: z.int().positive(),
  available: z.int().nonnegative(),
});

// Sent with PRICE_CHANGED.
export const priceChangeSchema = z.object({
  currentTotalCents: z.int().nonnegative(),
});

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    // Empty when there is nothing to add to the message.
    details: z.array(
      z.union([fieldProblemSchema, stockProblemSchema, priceChangeSchema]),
    ),
    requestId: z.string(),
  }),
});

export type StockProblem = z.infer<typeof stockProblemSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type ErrorDetail = ErrorResponse['error']['details'][number];
