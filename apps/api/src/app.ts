import express from 'express';
import { errorHandler, notFoundHandler } from './errors.ts';
import { healthRoutes } from './health.ts';
import { requestLogger } from './logger.ts';
import { productRoutes } from './products/routes.ts';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestLogger);
  app.use(express.json());

  app.use(healthRoutes);
  app.use(productRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
