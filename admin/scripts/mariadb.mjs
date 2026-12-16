// Connexion MariaDB des scripts en ligne de commande (DATABASE_URL, comme l'admin).
import mysql from "mysql2/promise";
import { loadEnv } from "./env.mjs";

export async function connect() {
  loadEnv();
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL manquante (.env.local) : mysql://utilisateur:motdepasse@hote:3306/vertex");
  const c = await mysql.createConnection({ uri: process.env.DATABASE_URL, ssl: ssl(), charset: "utf8mb4", timezone: "Z", multipleStatements: true });
  await c.query("SET time_zone = '+00:00'");
  return c;
}

/** Connexion chiffrée si DATABASE_CA (certificat PEM du serveur) est posé, comme l'admin. */
function ssl() {
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, "\n").trim();
  return ca ? { ca, rejectUnauthorized: true } : undefined;
}
