// Applique db/schema.sql (idempotent) sur la base MariaDB visée par DATABASE_URL.
import { readFileSync } from "node:fs";
import { connect } from "./mariadb.mjs";

const c = await connect();
await c.query(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
const [rows] = await c.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY 1");
console.log("tables :", rows.map((r) => r.t).join(", "));
await c.end();
