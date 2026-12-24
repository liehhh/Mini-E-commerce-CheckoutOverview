// Starts the whole project: database, migrations, seed, API and web app.
import { resolve } from 'node:path';
import { createServer as createWebServer, type ViteDevServer } from 'vite';
import { isProjectDatabase, pool } from '../apps/api/src/db/client.ts';
import { embedded, externalUrl } from '../apps/api/src/db/config.ts';
import { isPortInUse, startEmbedded } from '../apps/api/src/db/embedded.ts';
import { applyMigrations } from '../apps/api/src/db/migrate.ts';
import { seedProducts } from '../apps/api/src/db/seed.ts';
import { startServer } from '../apps/api/src/server.ts';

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
let web: ViteDevServer | undefined;

try {
  if (externalUrl) {
    // This server may be shared, so changing it is a deliberate step.
    console.log(
      'DATABASE_URL is set, so migrations and seed data are not applied. ' +
        'To apply them, run:\n  npm run db:migrate\n  npm run db:seed',
    );
  } else {
    await applyMigrations();
    await seedProducts();
  }

  web = await createWebServer({
    root: resolve(import.meta.dirname, '../apps/web'),
    clearScreen: false,
  });
  await web.listen();
  // Vite picks the next free port when 5173 is taken, so ask for the real one.
  const shopUrl = web.resolvedUrls?.local[0]?.replace(/\/$/, '');

  const stopApi = await startServer({ shopUrl });
  console.log(`\nShop is ready: ${shopUrl}`);

  // embedded-postgres also listens for Ctrl+C. It stops the database we started
  // and then ends this process.
  const stop = () => void Promise.all([web?.close(), stopApi()]);
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
  await web?.close();
  await pool.end();
  await database?.stop();
}
