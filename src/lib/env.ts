// Load .env locally; on Hostinger the settings are real environment variables
try {
  process.loadEnvFile();
} catch {
  // No .env file, which is normal on Hostinger
}

export function env(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}
