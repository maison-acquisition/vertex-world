// Petite requête ponctuelle sur le schéma vertex : node scripts/sql.mjs "SELECT ..."
import pg from "pg"; import { loadEnv } from "./env.mjs"; loadEnv();
const c = new pg.Client({ connectionString: process.env.DATABASE_URL_SESSION, options: "-c search_path=vertex" });
await c.connect(); const r = await c.query(process.argv[2]); console.log(r.command, r.rowCount, JSON.stringify(r.rows).slice(0, 800)); await c.end();
