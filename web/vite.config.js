import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run dev` serves the page on http://localhost:5173.
// Requests to /ws are forwarded to the Python server (uvicorn on port 8000),
// so the page and the server look like one site to the browser.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/ws': { target: 'ws://localhost:8000', ws: true },
      '/health': 'http://localhost:8000',
    },
  },
});
