// @ts-check
import { copyFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Copy server/start.mjs into the build after each build
const copyStartFile = {
  name: 'copy-start-file',
  hooks: {
    'astro:build:done': async () => {
      await copyFile('server/start.mjs', 'dist/server/start.mjs');
    },
  },
};

export default defineConfig({
  site: 'https://marketsverse.in',
  // Pages are pre-built unless they set `export const prerender = false`
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  integrations: [react(), copyStartFile],
  vite: {
    plugins: [tailwindcss()],
  },
});
