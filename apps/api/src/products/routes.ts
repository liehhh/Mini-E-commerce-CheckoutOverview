import { Router } from 'express';
import { listProducts } from './repository.ts';

export const productRoutes = Router();

productRoutes.get('/api/products', async (_req, res) => {
  res.json(await listProducts());
});
