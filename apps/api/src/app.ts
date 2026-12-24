import express from 'express';
import { cartRoutes } from './cart/routes.ts';
import { errorHandler, notFoundHandler } from './errors.ts';
import { healthRoutes } from './health.ts';
import { requestLogger } from './logger.ts';
import { orderRoutes } from './orders/routes.ts';
import { productRoutes } from './products/routes.ts';

export interface AppOptions {
  // Only the dev command sets this. It helps when someone opens the API's address.
  shopUrl?: string;
}

export function createApp({ shopUrl }: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestLogger);
  app.use(express.json());

  app.use(healthRoutes);
  app.use(productRoutes);
  app.use(cartRoutes);
  app.use(orderRoutes);

  if (shopUrl) {
    app.get('/', (_req, res) => res.redirect(shopUrl));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
