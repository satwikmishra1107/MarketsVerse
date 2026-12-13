import { createPool } from 'mysql2/promise';
import { env } from './env';

// One shared database connection pool, used by Better Auth and by our own queries
export const db = createPool({
  host: env('DB_HOST'),
  port: Number(process.env.DB_PORT ?? 3306),
  user: env('DB_USER'),
  password: env('DB_PASSWORD'),
  database: env('DB_NAME'),
  timezone: 'Z',
});
