import { relative } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { databaseUrl, embedded } from './config.ts';

export const pool = new pg.Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 5000,
});
export const db = drizzle(pool);

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
// For reads that work both inside and outside a transaction.
export type Reader = Pick<typeof db, 'select'>;

// Another PostgreSQL could be using our port, so check whose data it serves.
export async function isProjectDatabase() {
  const { rows } = await pool.query<{ data_directory: string }>(
    'SHOW data_directory',
  );
  return relative(embedded.dataDir, rows[0]?.data_directory ?? '') === '';
}
