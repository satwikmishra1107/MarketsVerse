import { betterAuth } from 'better-auth';
import { createPool } from 'mysql2/promise';

// Load .env locally; on Hostinger the settings are real environment variables
try {
  process.loadEnvFile();
} catch {
}

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

export const auth = betterAuth({
  baseURL: env('BETTER_AUTH_URL'),
  secret: env('BETTER_AUTH_SECRET'),
  database: createPool({
    host: env('DB_HOST'),
    port: Number(process.env.DB_PORT ?? 3306),
    user: env('DB_USER'),
    password: env('DB_PASSWORD'),
    database: env('DB_NAME'),
    timezone: 'Z',
  }),
  socialProviders: {
    google: {
      clientId: env('GOOGLE_CLIENT_ID'),
      clientSecret: env('GOOGLE_CLIENT_SECRET'),
      prompt: 'select_account',
    },
  },
  account: {
    // Encrypt Google tokens in the database
    encryptOAuthTokens: true,
  },
  advanced: {
    // Only send the login cookie over https
    useSecureCookies: true,
  },
  user: {
    additionalFields: {
      // Only the server can change this
      role: {
        type: ['member', 'host', 'admin'],
        required: false,
        defaultValue: 'member',
        input: false,
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
