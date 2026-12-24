import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Reads the same .env file as the API. A real environment variable wins.
  const { PORT } = loadEnv(mode, resolve(import.meta.dirname, '../..'), 'PORT');

  return {
    plugins: [react()],
    server: {
      // The browser sees one origin, so the API does not need CORS.
      proxy: { '/api': `http://localhost:${PORT || 3000}` },
    },
  };
});
