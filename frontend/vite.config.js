import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendOrigin = 'http://localhost:8080';

function isPortListening(port, pathname = '/') {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}${pathname}`, (res) => {
      res.resume();
      resolve(res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function demoLauncherPlugin() {
  return {
    name: 'erp-demo-launcher',
    configureServer(server) {
      if (process.env.ERP_DEMO_MODE === '1') return;
      server.middlewares.use('/api/demo/open', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        const demoPort = Number(process.env.DEMO_PORT || 4311);
        const hubDemoPort = Number(process.env.HUB_DEMO_PORT || 4310);
        const hostName = String(req.headers.host || '127.0.0.1').split(':')[0] || '127.0.0.1';
        const hubDemoScript = path.resolve(__dirname, '..', '..', 'malgudi-hub', 'docs', 'demo', 'run-demo.js');
        if (fs.existsSync(hubDemoScript) && !(await isPortListening(hubDemoPort, '/api/health'))) {
          const hubChild = spawn(process.execPath, [hubDemoScript], {
            cwd: path.resolve(__dirname, '..', '..', 'malgudi-hub'),
            env: { ...process.env, DEMO_PORT: String(hubDemoPort) },
            detached: true,
            stdio: 'ignore',
          });
          hubChild.unref();
        }
        if (!(await isPortListening(demoPort, '/api/hello'))) {
          const demoScript = path.resolve(__dirname, '..', 'docs', 'demo', 'run-demo.js');
          if (fs.existsSync(demoScript)) {
            const child = spawn(process.execPath, [demoScript], {
              cwd: path.resolve(__dirname, '..'),
              env: { ...process.env, DEMO_PORT: String(demoPort) },
              detached: true,
              stdio: 'ignore',
            });
            child.unref();
            for (let i = 0; i < 20; i++) {
              await new Promise((r) => setTimeout(r, 250));
              if (await isPortListening(demoPort, '/api/hello')) break;
            }
          }
        }
        res.statusCode = 302;
        res.setHeader('Location', `http://${hostName}:${demoPort}/?companyCode=DEMO-CRANES`);
        res.end();
      });
    },
  };
}

export default defineConfig({
  cacheDir: path.join(os.tmpdir(), 'malgudi-erp-vite-cache'),
  plugins: [react(), demoLauncherPlugin()],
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
