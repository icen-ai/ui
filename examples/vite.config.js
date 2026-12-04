import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const apps = resolve(root, 'apps');
const assistant = existsSync(apps) ? resolve(apps, 'assistant/server.js') : resolve(root, 'server.js');

export default defineConfig(async () => ({
  base: './',
  resolve: { alias: { '@shared': resolve(root, 'shared') } },
  plugins: existsSync(assistant) ? [(await import(pathToFileURL(assistant).href)).chatService()] : [],
  build: {
    rollupOptions: {
      input: existsSync(apps)
        ? [resolve(root, 'index.html'), ...readdirSync(apps).map((id) => resolve(apps, id, 'index.html'))]
        : resolve(root, 'index.html'),
    },
  },
}));
