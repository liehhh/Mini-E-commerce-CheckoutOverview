import { once } from 'node:events';
import { createServer } from 'node:http';
import { createApp, type AppOptions } from './app.ts';
import { pool } from './db/client.ts';
import { logger } from './logger.ts';

const SHUTDOWN_LIMIT_MS = 5000;

// Starts the API and returns a function that stops it.
export async function startServer(options?: AppOptions) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || 'localhost';

  // Without this listener, losing an idle connection would crash the process.
  pool.on('error', (error) => {
    logger.error({ err: error }, 'Lost an idle database connection');
  });

  const server = createServer(createApp(options));
  server.listen(port, host);
  await once(server, 'listening');
  logger.info(`API is ready on http://${host}:${port}`);

  return async function stopServer() {
    // Let open requests finish, but do not wait for them forever.
    const timer = setTimeout(
      () => server.closeAllConnections(),
      SHUTDOWN_LIMIT_MS,
    );
    server.close();
    await once(server, 'close');
    clearTimeout(timer);
    await pool.end();
    logger.info('API stopped');
  };
}

if (import.meta.main) {
  const stopServer = await startServer();
  process.once('SIGINT', () => void stopServer());
  process.once('SIGTERM', () => void stopServer());
}
