import { execSync } from 'node:child_process';
import { relative } from 'node:path';
import { pool } from './client.ts';
import { embedded, externalUrl } from './config.ts';

if (externalUrl) {
  throw new Error('Refusing to reset: DATABASE_URL is set.');
}

try {
  // Another PostgreSQL could be using the port, so check whose data this is.
  const { rows } = await pool.query<{ data_directory: string }>(
    'SHOW data_directory',
  );
  if (relative(embedded.dataDir, rows[0]?.data_directory ?? '') !== '') {
    throw new Error("Refusing to reset: this is not the project's database.");
  }

  // The drizzle schema records which migrations have been applied.
  await pool.query(`
    DROP SCHEMA IF EXISTS drizzle CASCADE;
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
  `);
  console.log('Local data deleted.');
} finally {
  await pool.end();
}

execSync('npm run db:migrate', { stdio: 'inherit' });
execSync('npm run db:seed', { stdio: 'inherit' });
