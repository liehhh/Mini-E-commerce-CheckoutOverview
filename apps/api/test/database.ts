import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import EmbeddedPostgres from 'embedded-postgres';
import { initdbFlags } from '../src/db/embedded.ts';

const migrationsFolder = resolve(import.meta.dirname, '../drizzle');
const envFile = resolve(import.meta.dirname, '../../../.env');

async function findFreePort() {
  const server = createServer().listen(0, 'localhost');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, 'close');
  return port;
}

// Starts a throwaway PostgreSQL in the system temp folder.
async function startTemporaryDatabase() {
  const databaseDir = await mkdtemp(join(tmpdir(), 'mini-checkout-test-'));
  const port = await findFreePort();
  const server = new EmbeddedPostgres({
    databaseDir,
    port,
    autoRehydrateSymlinks: true,
    initdbFlags,
    onLog: () => {},
  });
  await server.initialise();
  await server.start();

  return {
    url: `postgresql://postgres@localhost:${port}/postgres`,
    async stop() {
      await server.stop();
      // Windows can hold the files for a moment after the server exits.
      await rm(databaseDir, { recursive: true, maxRetries: 10 });
    },
  };
}

// Uses its own connection, because importing the application here would connect
// to the development database.
async function applyMigrations(url: string) {
  const db = drizzle(url);
  try {
    await migrate(db, { migrationsFolder });
  } finally {
    await db.$client.end();
  }
}

// Test processes start after this and inherit both variables.
function useDatabase(url: string) {
  process.env.DATABASE_URL = url;
  process.env.TEST_DATABASE_URL = url;
}

function isSameDatabase(a: string, b: string) {
  const [first, second] = [new URL(a), new URL(b)];
  return first.host === second.host && first.pathname === second.pathname;
}

// Vitest runs this once before all tests, and the returned function after them.
export default async function setup() {
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const { DATABASE_URL, TEST_DATABASE_URL } = process.env;

  // Tests delete data, so never let them use the development database.
  if (
    DATABASE_URL &&
    TEST_DATABASE_URL &&
    isSameDatabase(DATABASE_URL, TEST_DATABASE_URL)
  ) {
    throw new Error('TEST_DATABASE_URL must not be the same as DATABASE_URL.');
  }

  if (TEST_DATABASE_URL) {
    await applyMigrations(TEST_DATABASE_URL);
    useDatabase(TEST_DATABASE_URL);
    return;
  }

  const temporary = await startTemporaryDatabase();
  try {
    await applyMigrations(temporary.url);
  } catch (error) {
    await temporary.stop();
    throw error;
  }
  useDatabase(temporary.url);
  return () => temporary.stop();
}
