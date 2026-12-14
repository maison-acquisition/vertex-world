// Applique db/schema.sql (idempotent) sur la base visée par DATABASE_URL_SESSION.
import { readFileSync } from "node:fs";
import pg from "pg";
import { loadEnv } from "./env.mjs";
loadEnv();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_SESSION });
await client.connect();
await client.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
const { rows } = await client.query(
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'vertex' ORDER BY 1",
);
console.log("schéma vertex :", rows.map((r) => r.table_name).join(", "));
await client.end();
