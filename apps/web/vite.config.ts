import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // The browser sees one origin, so the API does not need CORS.
    proxy: { '/api': `http://localhost:${process.env.PORT || 3000}` },
  },
});
