import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import EmbeddedPostgres from 'embedded-postgres';
import { embedded, externalUrl } from './config.ts';

class LocalPostgres extends EmbeddedPostgres {
  // The package calls stop() when this script receives Ctrl+C.
  override async stop() {
    if (process.platform !== 'win32') {
      return super.stop();
    }
    // On Windows the package force-kills the server. Ctrl+C has already reached
    // PostgreSQL too, so wait for its own clean shutdown, which ends by deleting
    // this file.
    while (existsSync(join(embedded.dataDir, 'postmaster.pid'))) {
      await sleep(100);
    }
  }
}

function isPortInUse(port: number) {
  return new Promise<boolean>((resolve) => {
    const socket = connect({ port, host: 'localhost' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function start() {
  const server = new LocalPostgres({
    databaseDir: embedded.dataDir,
    port: embedded.port,
    // Recreates library links on macOS and Linux if npm skipped install scripts.
    autoRehydrateSymlinks: true,
    initdbFlags: [
      // No password, because the server is local-only and holds sample data.
      // PostgreSQL listens only on localhost unless configured otherwise.
      '--auth=trust',
      // PostgreSQL's built-in locale sorts and compares text the same on every OS.
      '--encoding=UTF8',
      '--locale-provider=builtin',
      '--builtin-locale=C.UTF-8',
      '--locale=C',
      '--lc-messages=C',
    ],
  });

  if (!existsSync(join(embedded.dataDir, 'PG_VERSION'))) {
    await server.initialise();
  }
  await server.start();
  console.log(`PostgreSQL is ready on port ${embedded.port}. Ctrl+C stops it.`);
}

if (externalUrl) {
  console.log('DATABASE_URL is set, so there is no embedded server to start.');
} else if (await isPortInUse(embedded.port)) {
  console.error(
    `Port ${embedded.port} is already in use. If db:start is running in another ` +
      'terminal, use that one. Otherwise stop the program using the port, or set DATABASE_URL.',
  );
  process.exitCode = 1;
} else {
  await start();
}
