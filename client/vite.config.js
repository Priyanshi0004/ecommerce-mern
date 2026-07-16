import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The proxy is the highest-leverage decision in the project. The client fetches
// relative paths (/api/..., /images/...), Vite forwards them to the API, and the
// browser therefore only ever makes SAME-ORIGIN requests: no CORS, no preflight,
// no credentials:'include' subtleties, and cookies are first-party. The same
// relative paths then work unchanged in a single-origin production build.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5050', changeOrigin: true },
      '/images': { target: 'http://localhost:5050', changeOrigin: true },
    },
  },
});
