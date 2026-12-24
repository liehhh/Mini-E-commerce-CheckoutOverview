import { isProjectDatabase, pool } from './db/client.ts';
import { embedded, externalUrl } from './db/config.ts';
import { isPortInUse, startEmbedded } from './db/embedded.ts';
import { applyMigrations } from './db/migrate.ts';
import { seedProducts } from './db/seed.ts';
import { startServer } from './server.ts';

async function startDatabaseIfNeeded() {
  if (externalUrl) {
    return undefined;
  }
  if (!(await isPortInUse(embedded.port))) {
    return startEmbedded();
  }
  if (!(await isProjectDatabase())) {
    throw new Error(
      `Port ${embedded.port} is used by another program. Stop it, or set DATABASE_URL.`,
    );
  }
  console.log('Using the database that is already running.');
  return undefined;
}

const database = await startDatabaseIfNeeded();

try {
  await applyMigrations();
  await seedProducts();
  const stopServer = await startServer();
  // embedded-postgres also listens for Ctrl+C and stops the database we started.
  process.once('SIGINT', () => void stopServer());
  process.once('SIGTERM', () => void stopServer());
} catch (error) {
  console.error(error);
  process.exitCode = 1;
  await pool.end();
  await database?.stop();
}
