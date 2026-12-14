// Opens the SSH tunnel to the Hostinger database while `pnpm dev` runs.
// The server's address comes from .env, so it never ends up in the public repo:
//   SSH_TUNNEL_HOST=username@server-ip
//   SSH_TUNNEL_PORT=65002
// Without SSH_TUNNEL_HOST it does nothing, for anyone using their own database.
import { spawn } from 'node:child_process';

try {
  process.loadEnvFile();
} catch {
  // No .env file
}

const host = process.env.SSH_TUNNEL_HOST;
const port = process.env.SSH_TUNNEL_PORT ?? '22';
// Local port 3307 → the database on the server itself (127.0.0.1:3306 as the server sees it)
const forward = '3307:127.0.0.1:3306';

if (!host) {
  console.log('No SSH_TUNNEL_HOST in .env, so no tunnel. Using DB_HOST directly.');
  // Stay running: `pnpm dev` stops the site when this script stops
  setInterval(() => {}, 1 << 30);
} else {
  console.log(`Opening tunnel: localhost:3307 → database on ${host}`);
  const ssh = spawn('ssh', ['-N', '-o', 'ExitOnForwardFailure=yes', '-L', forward, '-p', port, host], { stdio: 'inherit' });
  ssh.on('exit', (code) => process.exit(code ?? 1));
}
