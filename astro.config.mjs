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
  security: {
    // The live site's own addresses. Behind Hostinger's proxy Astro can't tell its address on its own,
    // so without this every form post from marketsverse.in fails the same-site check with a 403.
    allowedDomains: [
      { hostname: 'marketsverse.in', protocol: 'https' },
      { hostname: 'www.marketsverse.in', protocol: 'https' },
    ],
  },
  adapter: node({
    mode: 'standalone',
    // Largest request the server accepts (12 MB). Enough for an application with a photo and an ID.
    bodySizeLimit: 12 * 1024 * 1024,
  }),
  integrations: [react(), copyStartFile],
  vite: {
    plugins: [tailwindcss()],
  },
});
