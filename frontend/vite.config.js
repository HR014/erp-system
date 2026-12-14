import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendOrigin = 'http://localhost:8080';

export default defineConfig({
  cacheDir: path.join(os.tmpdir(), 'malgudi-erp-vite-cache'),
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: backendOrigin,
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (outgoing, incoming) => {
            const protocol = incoming.socket.encrypted ? 'https' : 'http';
            // Forward same-origin browser requests as same-origin at the backend.
            if (incoming.headers.origin === `${protocol}://${incoming.headers.host}`) {
              outgoing.setHeader('Origin', backendOrigin);
            }
          });
        }
      }
    }
  }
});
