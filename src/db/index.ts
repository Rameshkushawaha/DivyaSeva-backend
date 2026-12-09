import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { config } from "../config";

export type { PoolClient };

/**
 * One pooled client set shared by the whole API. Parameterized queries
 * are the norm here — never concatenate user input into SQL.
 */
export const pool = new Pool({
  ...config.pg,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on("error", (err) => {
  console.error("[db] unexpected pool error:", err.message);
});

/** Run a parameterized query; returns the rows array. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<T[]> {
  const result = await pool.query<T>(text, params as never[]);
  return result.rows;
}
export async function checkDatabase() {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("PostgreSQL connected:", result.rows[0]);
  } catch (error) {
    console.error("PostgreSQL connection failed:", error);
  }
}
/** Run one logical unit of work in a transaction. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
