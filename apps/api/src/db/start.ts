import { embedded, externalUrl } from './config.ts';
import { isPortInUse, startEmbedded } from './embedded.ts';

if (externalUrl) {
  console.log('DATABASE_URL is set, so there is no embedded server to start.');
} else if (await isPortInUse(embedded.port)) {
  console.error(
    `Port ${embedded.port} is already in use. If db:start is running in another ` +
      'terminal, use that one. Otherwise stop the program using the port, or set DATABASE_URL.',
  );
  process.exitCode = 1;
} else {
  // Keeps running until Ctrl+C.
  await startEmbedded();
}
