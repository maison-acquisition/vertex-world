import "server-only";
import { one, q } from "./db";

/**
 * Limite d'essais contre le forçage des mots de passe et des codes :
 * au-delà de `max` échecs en 15 minutes, la clé est bloquée le temps
 * que les plus anciens échecs sortent de la fenêtre.
 */
const WINDOW = "15 minutes";

export async function isBlocked(key: string, max = 8): Promise<boolean> {
  const r = await one<{ n: number }>(`SELECT count(*)::int AS n FROM auth_failures WHERE key = $1 AND at > now() - interval '${WINDOW}'`, [key]);
  return (r?.n ?? 0) >= max;
}

export async function recordFailure(key: string) {
  await q("INSERT INTO auth_failures (key) VALUES ($1)", [key]);
  // Ménage au passage : rien ne sert de garder les échecs anciens.
  await q("DELETE FROM auth_failures WHERE at < now() - interval '1 day'");
}

export async function clearFailures(key: string) {
  await q("DELETE FROM auth_failures WHERE key = $1", [key]);
}

export const BLOCKED_MSG = "Trop d'essais. Réessayez dans 15 minutes.";
