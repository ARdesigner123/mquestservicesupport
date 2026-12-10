import "server-only";
import { Pool, type QueryResultRow } from "pg";

// One pool per server instance. Neon's pooled connection string keeps this
// cheap on Vercel. TLS is enforced through `sslmode=require` in DATABASE_URL.
const globalForDb = globalThis as unknown as { mqPool?: Pool };

function makePool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString) || connectionString.includes("host=/");
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: true },
  });
}

export function pool(): Pool {
  if (!globalForDb.mqPool) globalForDb.mqPool = makePool();
  return globalForDb.mqPool;
}

/** Parameterised query only – never build SQL by string concatenation. */
export async function q<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool().query<T>(text, params);
  return res.rows;
}
