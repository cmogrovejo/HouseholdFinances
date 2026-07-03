import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// ---------------------------------------------------------------------------
// Singleton Drizzle client — reuse across hot-reloads in development.
// DATABASE_URL must be set in the environment (e.g. .env.local).
// ---------------------------------------------------------------------------

declare global {
  // eslint-disable-next-line no-var
  var _pgClient: ReturnType<typeof postgres> | undefined;
}

function createClient() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }
  return postgres(process.env.DATABASE_URL);
}

// In development, preserve the connection across Next.js hot-reloads to avoid
// exhausting connection limits.
const client =
  process.env.NODE_ENV === 'development'
    ? (globalThis._pgClient ??= createClient())
    : createClient();

if (process.env.NODE_ENV === 'development') {
  globalThis._pgClient = client;
}

export const db = drizzle(client);

export type DrizzleDb = typeof db;
