import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DEV_PORT = 5173;

function stripCsp(): Plugin {
  return {
    name: 'tikitaka-strip-csp',
    apply: 'serve',
    transformIndexHtml: (html) => html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, ''),
  };
}

function launchElectron(): Plugin {
  return {
    name: 'tikitaka-launch-electron',
    apply: (_config, { command, mode }) => command === 'serve' && mode === 'desktop',
    configureServer(server) {
      server.httpServer?.once('listening', () => {
        const electron: unknown = createRequire(import.meta.url)('electron');
        if (typeof electron !== 'string') return;
        const child = spawn(electron, ['.'], { stdio: 'inherit', env: { ...process.env, TIKITAKA_DEV_URL: `http://localhost:${DEV_PORT}` } });
        child.on('exit', () => { server.close().finally(() => process.exit(0)); });
      });
    },
  };
}

export default defineConfig({
  root: 'src',
  base: './',
  plugins: [react(), stripCsp(), launchElectron()],
  server: { port: DEV_PORT, strictPort: true },
  build: { outDir: '../out/renderer', emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
