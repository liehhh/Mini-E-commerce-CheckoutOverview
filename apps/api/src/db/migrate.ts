import { resolve } from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './client.ts';

const migrationsFolder = resolve(import.meta.dirname, '../../drizzle');

export async function applyMigrations() {
  await migrate(db, { migrationsFolder });
}

if (import.meta.main) {
  try {
    await applyMigrations();
    console.log('Migrations applied.');
  } finally {
    await pool.end();
  }
}
