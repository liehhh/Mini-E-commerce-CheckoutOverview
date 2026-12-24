import { resolve } from 'node:path';
import { build, preview } from 'vite';
import { startTemporaryDatabase } from '../apps/api/test/database.ts';

// Not the ports of npm run dev, so both can run at the same time.
const API_PORT = 3100;
const SHOP_PORT = 5175;
export const SHOP_URL = `http://localhost:${SHOP_PORT}`;

// Playwright runs this once before the test, and the returned function after it.
export default async function setup() {
  const database = await startTemporaryDatabase();
  try {
    process.env.DATABASE_URL = database.url;
    process.env.PORT = String(API_PORT);
    process.env.LOG_LEVEL = 'silent';

    // These read the variables above when they load, so import them only now.
    const { databaseUrl } = await import('../apps/api/src/db/config.ts');
    const { applyMigrations } = await import('../apps/api/src/db/migrate.ts');
    const { seedProducts } = await import('../apps/api/src/db/seed.ts');
    const { startServer } = await import('../apps/api/src/server.ts');

    if (databaseUrl !== database.url) {
      throw new Error('Refusing to continue: this is not the test database.');
    }
    await applyMigrations();
    await seedProducts();
    const stopApi = await startServer();

    // Tests the production build of the web app.
    const root = resolve(import.meta.dirname, '../apps/web');
    await build({ root, logLevel: 'warn' });
    const web = await preview({
      root,
      preview: { port: SHOP_PORT, strictPort: true },
    });

    return async () => {
      await web.close();
      await stopApi();
      await database.stop();
    };
  } catch (error) {
    await database.stop();
    throw error;
  }
}
