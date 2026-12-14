import { neon } from '@neondatabase/serverless';

/** Server-only. Never expose DATABASE_URL through NEXT_PUBLIC_* variables. */
export function database() {
  const connectionString = process.env.DATABASE_URL;
  return connectionString ? neon(connectionString) : null;
}
