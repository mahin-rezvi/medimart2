import { Pool } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;

let pool: Pool | undefined;

export function getPool() {
  if (!connectionString) return undefined;
  if (!pool) {
    pool = new Pool({ connectionString });
  }
  return pool;
}

export async function query(text: string, params: unknown[] = []) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
  }

  const p = getPool();
  if (!p) throw new Error("Could not create database pool.");

  try {
    return await p.query(text, params);
  } catch (error: any) {
    if (error.code !== '23505') {
      console.error("Database query failed:", error);
    }
    throw error;
  }
}
