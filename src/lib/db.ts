import { Pool } from "pg";
import type { UserRecord } from "./types";

declare global {
  var __crudPgPool: Pool | undefined;
  var __crudSchemaReady: Promise<void> | undefined;
}

function createPool(): Pool {
  if (process.env.DATABASE_URL) {
    return new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }

  return new Pool({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? "postgres",
    password: process.env.DB_PASSWORD ?? "ankit@1520",
    database: process.env.DB_NAME ?? "crudOne",
    max: 10,
    idleTimeoutMillis: 30_000,
  });
}

/**
 * Reuse a single PostgreSQL connection pool across Next.js dev hot reloads.
 */
export const pool: Pool = globalThis.__crudPgPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalThis.__crudPgPool = pool;
}

/**
 * Ensure the `users` table and ordering index exist in `crudOne`.
 */
export async function ensureSchema(): Promise<void> {
  if (!globalThis.__crudSchemaReady) {
    globalThis.__crudSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          age INTEGER NOT NULL CHECK (age >= 1),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          image_key TEXT,
          image_url TEXT
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_users_created_at
        ON users (created_at DESC, id DESC);
      `);
    })().catch((err) => {
      globalThis.__crudSchemaReady = undefined;
      throw err;
    });
  }

  await globalThis.__crudSchemaReady;
}

export const USER_SELECT_COLUMNS = `
  id,
  name,
  email,
  age,
  image_key,
  image_url,
  to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at,
  to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS updated_at
`;

/**
 * Fetch users ordered newest-first, optionally filtered by name or email.
 */
export async function listUsers(search?: string): Promise<UserRecord[]> {
  await ensureSchema();
  const trimmed = search?.trim() ?? "";

  if (!trimmed) {
    const result = await pool.query<UserRecord>(
      `SELECT ${USER_SELECT_COLUMNS}
       FROM users
       ORDER BY created_at DESC, id DESC`
    );
    return result.rows;
  }

  const pattern = `%${trimmed}%`;
  const result = await pool.query<UserRecord>(
    `SELECT ${USER_SELECT_COLUMNS}
     FROM users
     WHERE name ILIKE $1 OR email ILIKE $1
     ORDER BY created_at DESC, id DESC`,
    [pattern]
  );
  return result.rows;
}
