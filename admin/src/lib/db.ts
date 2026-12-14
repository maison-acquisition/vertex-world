import "server-only";
import pg from "pg";

// Les nombres sortent en nombres, les horodatages en chaînes ISO (pièges notés
// lors de la migration de l'ancienne plateforme vers Postgres).
pg.types.setTypeParser(20, Number);
pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString());
pg.types.setTypeParser(1114, (v) => new Date(v + "Z").toISOString());

const g = globalThis as unknown as { vertexPool?: pg.Pool };

export const pool =
  g.vertexPool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    options: "-c search_path=vertex",
  });
if (process.env.NODE_ENV !== "production") g.vertexPool = pool;

export async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await pool.query(sql, params);
  return rows as T[];
}

export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
