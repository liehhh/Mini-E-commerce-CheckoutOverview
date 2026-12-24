import { createOrderRequestSchema } from '@mini-checkout/contracts';
import { Router } from 'express';
import { z } from 'zod';
import { cancelOrder, createOrder, getOrder } from './service.ts';

const headersSchema = z.object({ 'idempotency-key': z.uuid() });
const paramsSchema = z.object({ id: z.uuid() });

export const orderRoutes = Router();

orderRoutes.post('/api/orders', async (req, res) => {
  const { 'idempotency-key': key } = headersSchema.parse(req.headers);
  const request = createOrderRequestSchema.parse(req.body);

  const { order, created } = await createOrder(key, request);
  res.status(created ? 201 : 200).json(order);
});

orderRoutes.get('/api/orders/:id', async (req, res) => {
  const { id } = paramsSchema.parse(req.params);
  res.json(await getOrder(id));
});

orderRoutes.post('/api/orders/:id/cancel', async (req, res) => {
  const { id } = paramsSchema.parse(req.params);
  res.json(await cancelOrder(id));
});
