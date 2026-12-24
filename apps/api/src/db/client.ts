import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { databaseUrl } from './config.ts';

export const pool = new pg.Pool({ connectionString: databaseUrl });
export const db = drizzle(pool);
