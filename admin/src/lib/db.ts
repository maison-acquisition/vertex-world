import "server-only";
import mysql from "mysql2/promise";

// Base MariaDB (passage depuis PostgreSQL le 16/12/2026 : le serveur du client
// n'accepte que MariaDB). Le code garde l'écriture « $1, $2… » des requêtes :
// prep() la traduit en « ? » de MariaDB, dans l'ordre et avec les répétitions.
//
// Ce que MariaDB rend différemment de PostgreSQL, remis comme avant ici :
// - les colonnes JSON arrivent en texte : relues en objets (liste JSON_COLS) ;
// - les booléens sont des TINYINT(1) : rendus en true/false ;
// - les dates (DATETIME en heure universelle) : rendues en chaînes ISO « …Z ».

/** Colonnes JSON, par « table.colonne » (le nom d'origine, même sous un alias). */
const JSON_COLS = new Set([
  "content.value", "content.draft", "settings.value", "posts.body", "posts.media",
  "products.name", "products.description", "variants.motif", "variants.colors", "variants.ages",
  "variants.images", "messages.payload", "webhooks.events", "categories.name",
]);
/** Colonnes calculées (sans table d'origine) qui portent du JSON. */
const JSON_ALIASES = new Set(["value"]);

type Field = { type: string; length: number; name: string; orgTable?: string; orgName?: string; table?: string; string(): string | null };

function typeCast(field: Field, next: () => unknown) {
  if (field.type === "TINY" && field.length === 1) {
    const v = field.string();
    return v === null ? null : v === "1";
  }
  if (field.type === "DATETIME" || field.type === "TIMESTAMP") {
    const v = field.string();
    return v === null ? null : v.replace(" ", "T") + "Z";
  }
  if (field.type === "BLOB" || field.type === "VAR_STRING" || field.type === "STRING" || field.type === "JSON") {
    const orig = field.orgTable && field.orgName ? `${field.orgTable}.${field.orgName}` : "";
    if (orig ? JSON_COLS.has(orig) : JSON_ALIASES.has(field.name)) {
      const v = field.string();
      return v === null ? null : JSON.parse(v);
    }
  }
  return next();
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/;

/** Valeur JS → valeur pour MariaDB (objets et listes en JSON, dates ISO en dates). */
function conv(v: unknown): unknown {
  if (v === undefined) return null;
  if (v === null || v instanceof Date || Buffer.isBuffer(v)) return v;
  if (typeof v === "string" && ISO.test(v)) return new Date(v);
  if (typeof v === "object") return JSON.stringify(v);
  return v;
}

/** « $1 … $n » → « ? », avec les paramètres remis dans l'ordre d'apparition. */
export function prep(sql: string, params: unknown[] = []): [string, unknown[]] {
  const out: unknown[] = [];
  const s = sql.replace(/\$(\d+)/g, (_, n: string) => {
    out.push(conv(params[Number(n) - 1]));
    return "?";
  });
  return [s, out];
}

const g = globalThis as unknown as { vertexPool?: mysql.Pool };

function makePool() {
  const p = mysql.createPool({
    uri: process.env.DATABASE_URL,
    ssl: sslOptions(),
    connectionLimit: 5,
    charset: "utf8mb4",
    timezone: "Z",
    decimalNumbers: true,
    typeCast: typeCast as unknown as mysql.TypeCast,
  });
  // Toutes les dates en heure universelle, comme les timestamptz d'avant.
  p.pool.on("connection", (c) => c.query("SET time_zone = '+00:00'"));
  return p;
}

/** Connexion chiffrée quand DATABASE_CA (le certificat PEM du serveur, \n acceptés) est posé ; vérifie le certificat. */
function sslOptions(): mysql.SslOptions | undefined {
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n").trim();
  return ca ? { ca, rejectUnauthorized: true } : undefined;
}

export const pool = g.vertexPool ?? makePool();
if (process.env.NODE_ENV !== "production") g.vertexPool = pool;

export type Result<T> = { rows: T[]; rowCount: number; insertId: number };

type Queryable = Pick<mysql.Pool, "query">;

async function run<T>(db: Queryable, sql: string, params: unknown[] = []): Promise<Result<T>> {
  const [s, p] = prep(sql, params);
  const [res] = await db.query(s, p);
  if (Array.isArray(res)) return { rows: res as T[], rowCount: res.length, insertId: 0 };
  const h = res as mysql.ResultSetHeader;
  return { rows: [], rowCount: h.affectedRows, insertId: h.insertId };
}

/** Lignes d'un SELECT (liste vide pour une écriture). */
export async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await run<T>(pool, sql, params)).rows;
}

export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}

/** Écriture : nombre de lignes touchées et identifiant créé (remplace RETURNING). */
export async function exec(sql: string, params: unknown[] = []) {
  const r = await run(pool, sql, params);
  return { rowCount: r.rowCount, insertId: r.insertId };
}

/** Connexion d'une transaction, avec la même forme que l'ancien client pg. */
export type Conn = { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<Result<T>> };

export async function tx<T>(fn: (c: Conn) => Promise<T>): Promise<T> {
  const c = await pool.getConnection();
  const conn: Conn = { query: (sql, params) => run(c, sql, params) };
  try {
    await c.beginTransaction();
    const r = await fn(conn);
    await c.commit();
    return r;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}

/** « id IN (…) » pour une liste (remplace « = ANY($1) ») : placeholders numérotés à partir de `from`. */
export function inList(n: number, from = 1) {
  return n ? `(${Array.from({ length: n }, (_, i) => `$${from + i}`).join(", ")})` : "(NULL)";
}

/** Erreur de doublon sur une colonne UNIQUE (code 23505 de PostgreSQL). */
export const isDuplicate = (e: unknown) => (e as { code?: string })?.code === "ER_DUP_ENTRY";
