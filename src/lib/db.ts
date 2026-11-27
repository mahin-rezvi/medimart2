import { Pool } from "pg";

let pool: Pool | null = null;

export function getDbClient() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }

    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });
  }

  return pool;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  const client = getDbClient();
  const result = await client.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function queryMany<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return query<T>(text, params);
}
