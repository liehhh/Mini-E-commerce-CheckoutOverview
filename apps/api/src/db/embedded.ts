import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { connect } from 'node:net';
import { dirname, join } from 'node:path';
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

// Must be below 5 seconds, when the package ends our process after Ctrl+C.
const STOP_LIMIT_MS = 4000;

// On Windows the package stops PostgreSQL with `taskkill /t`, which kills its
// worker processes first. PostgreSQL can start a new worker just before it is
// killed itself. That worker is left running and keeps our process open too, so
// ask PostgreSQL to shut itself down instead.
export class LocalPostgres extends EmbeddedPostgres {
  private stopping?: Promise<void>;

  // Called by the package on Ctrl+C, and by our own code.
  override stop() {
    this.stopping ??=
      process.platform === 'win32' ? this.stopOnWindows() : super.stop();
    return this.stopping;
  }

  private async stopOnWindows() {
    // The package marks this field private, but has no other way to reach it.
    const server = this['process'] as ChildProcess | undefined;
    if (!server || server.exitCode !== null) {
      return;
    }

    const exited = once(server, 'exit').then(() => true);
    const pgCtl = spawn(
      join(dirname(server.spawnfile), 'pg_ctl'),
      ['stop', '-D', this.options.databaseDir, '-m', 'fast', '--no-wait'],
      { stdio: 'ignore' },
    );
    pgCtl.once('error', (error) => console.error(error.message));

    const timeLimit = sleep(STOP_LIMIT_MS, false, { ref: false });
    if (!(await Promise.race([exited, timeLimit]))) {
      console.error(
        `PostgreSQL did not stop within ${STOP_LIMIT_MS / 1000} seconds, ` +
          `so its process ${server.pid} was ended. No saved data is lost.`,
      );
      server.kill();
      await exited;
    }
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
