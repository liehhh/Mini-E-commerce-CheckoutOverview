import { Router } from 'express';
import { pool } from './db/client.ts';
import { AppError } from './errors.ts';

export const healthRoutes = Router();

healthRoutes.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
  } catch (cause) {
    const error = new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'The database is unreachable.',
    );
    error.cause = cause;
    throw error;
  }
  res.json({ status: 'ok' });
});
