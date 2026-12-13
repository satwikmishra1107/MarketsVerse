import { betterAuth } from 'better-auth';
import { db } from './db';
import { env } from './env';

export const auth = betterAuth({
  baseURL: env('BETTER_AUTH_URL'),
  secret: env('BETTER_AUTH_SECRET'),
  database: db,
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
});

export type Session = typeof auth.$Infer.Session;
