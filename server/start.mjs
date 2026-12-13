// Starts the live site: Astro's server plus our safety headers (Hostinger entry file: server/start.mjs)

import http from 'node:http';

// Stop Astro from starting its own server, so we can start it below
process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler: astroHandler } = await import('./entry.mjs');

const securityHeaders = {
  // Other websites can't show our pages inside theirs
  'Content-Security-Policy': "frame-ancestors 'none'",

  // Browsers always use https for this site
  'Strict-Transport-Security': 'max-age=31536000',

  // Browsers don't guess file types
  'X-Content-Type-Options': 'nosniff',
};

const server = http.createServer((request, response) => {
  for (const [name, value] of Object.entries(securityHeaders)) {
    response.setHeader(name, value);
  }
  astroHandler(request, response);
});

// Hostinger sets PORT to 3000
const port = Number(process.env.PORT ?? 4321);
const host = process.env.HOST ?? 'localhost';

server.listen(port, host, () => {
  console.log(`MarketsVerse is running on http://${host}:${port}`);
});
