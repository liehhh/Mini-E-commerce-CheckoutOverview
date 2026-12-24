import { pool } from '../src/db/client.ts';
import { databaseUrl } from '../src/db/config.ts';

// Empties the test database, and refuses to touch any other.
export async function resetDatabase() {
  if (databaseUrl !== process.env.TEST_DATABASE_URL) {
    throw new Error('Refusing to delete data: this is not the test database.');
  }
  await pool.query('TRUNCATE products, orders, order_items');
}
