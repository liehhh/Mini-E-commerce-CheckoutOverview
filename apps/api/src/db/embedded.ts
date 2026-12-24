import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import EmbeddedPostgres from 'embedded-postgres';
import { embedded } from './config.ts';

export const initdbFlags = [
  // No password, because the server is local-only and holds sample data.
  // PostgreSQL listens only on localhost unless configured otherwise.
  '--auth=trust',
  // PostgreSQL's built-in locale sorts and compares text the same on every OS.
  '--encoding=UTF8',
  '--locale-provider=builtin',
  '--builtin-locale=C.UTF-8',
  '--locale=C',
  '--lc-messages=C',
];

const pidFile = join(embedded.dataDir, 'postmaster.pid');

class LocalPostgres extends EmbeddedPostgres {
  private stopping?: Promise<void>;

  // Called by the package on Ctrl+C, and by our own code after a failure.
  override stop() {
    this.stopping ??= this.shutDown();
    return this.stopping;
  }

  private async shutDown() {
    // On Windows the package force-kills the server. After Ctrl+C, which also
    // reaches PostgreSQL, give it time to shut down cleanly first. It deletes
    // this file when it is done.
    if (process.platform === 'win32') {
      for (let i = 0; i < 30 && existsSync(pidFile); i++) {
        await sleep(100);
      }
      if (!existsSync(pidFile)) {
        return;
      }
    }
    await super.stop();
  }
}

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
