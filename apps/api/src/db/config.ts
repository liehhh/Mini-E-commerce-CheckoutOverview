import { resolve } from 'node:path';

export const externalUrl = process.env.DATABASE_URL;

export const embedded = {
  dataDir: resolve(import.meta.dirname, '../../../../.data/postgres'),
  port: 5433,
};

// The embedded server accepts local connections only, so it has no password.
export const databaseUrl =
  externalUrl || `postgresql://postgres@localhost:${embedded.port}/postgres`;
