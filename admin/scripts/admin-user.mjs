// Crée (ou remet à zéro) un accès à l'admin : node scripts/admin-user.mjs <email> <mot de passe> <nom> [role]
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";
import { loadEnv } from "./env.mjs";
loadEnv();
const [email, pw, name, role = "gerant"] = process.argv.slice(2);
if (!email || !pw || !name) throw new Error("usage : admin-user.mjs <email> <mdp> <nom> [gerant|redacteur|livreur]");
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
const c = new pg.Client({ connectionString: process.env.DATABASE_URL_SESSION });
await c.connect();
await c.query(
  `INSERT INTO vertex.users (email, name, role, password_hash) VALUES (lower($1), $2, $3, $4)
   ON CONFLICT (email) DO UPDATE SET name = excluded.name, role = excluded.role, password_hash = excluded.password_hash, active = true`,
  [email, name, role, hash],
);
console.log(`accès prêt : ${email} (${role})`);
await c.end();
