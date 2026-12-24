import { quoteRequestSchema } from '@mini-checkout/contracts';
import { Router } from 'express';
import { quoteCart } from './quote.ts';

export const cartRoutes = Router();

cartRoutes.post('/api/cart/quote', async (req, res) => {
  const { items } = quoteRequestSchema.parse(req.body);
  res.json(await quoteCart(items));
});
