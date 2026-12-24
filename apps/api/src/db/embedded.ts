import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { embedded } from './config.ts';
import { initdbFlags, LocalPostgres } from './local-postgres.ts';

export function isPortInUse(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = connect({ port, host: 'localhost' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

export async function startEmbedded() {
  const server = new LocalPostgres({
    databaseDir: embedded.dataDir,
    port: embedded.port,
    // Recreates library links on macOS and Linux if npm skipped install scripts.
    autoRehydrateSymlinks: true,
    initdbFlags,
  });

  if (!existsSync(join(embedded.dataDir, 'PG_VERSION'))) {
    await server.initialise();
  }
  await server.start();
  console.log(`PostgreSQL is ready on port ${embedded.port}.`);
  return server;
}
