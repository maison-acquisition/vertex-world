// Crée (ou remet à zéro) un accès à l'admin : node scripts/admin-user.mjs <email> <mot de passe> <nom> [role]
import { randomBytes, scryptSync } from "node:crypto";
import { connect } from "./mariadb.mjs";

const [email, pw, name, role = "gerant"] = process.argv.slice(2);
if (!email || !pw || !name) throw new Error("usage : admin-user.mjs <email> <mdp> <nom> [gerant|redacteur|livreur]");
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
const c = await connect();
await c.query(
  `INSERT INTO users (email, name, role, password_hash) VALUES (lower(?), ?, ?, ?)
   ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), password_hash = VALUES(password_hash), active = TRUE`,
  [email, name, role, hash],
);
console.log(`accès prêt : ${email} (${role})`);
await c.end();
