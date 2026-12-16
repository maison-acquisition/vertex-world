import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { exec, one, q } from "./db";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** Crée une clé : renvoyée en clair UNE seule fois, seule l'empreinte est gardée. */
export async function createApiKey(name: string, canWrite: boolean, userId: number) {
  const key = `vx_${randomBytes(24).toString("base64url")}`;
  await q("INSERT INTO api_keys (name, prefix, key_hash, can_write, created_by) VALUES ($1, $2, $3, $4, $5)", [
    name, key.slice(0, 10), sha(key), canWrite, userId,
  ]);
  return key;
}

/** Vérifie l'en-tête « Authorization: Bearer vx_… » (ou X-Api-Key). */
export async function checkApiKey(req: Request) {
  const raw = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || req.headers.get("x-api-key") || "";
  if (!raw.startsWith("vx_")) return null;
  const key = await one<{ id: number; name: string; can_write: boolean }>(
    "SELECT id, name, can_write FROM api_keys WHERE key_hash = $1 AND revoked_at IS NULL",
    [sha(raw)],
  );
  if (key) await exec("UPDATE api_keys SET last_used_at = now(3) WHERE id = $1", [key.id]);
  return key;
}
