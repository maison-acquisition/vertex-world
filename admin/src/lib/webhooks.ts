import "server-only";
import { createHmac } from "node:crypto";
import { q } from "./db";

export const EVENTS = {
  "commande.creee": "Nouvelle commande",
  "commande.statut": "Changement de statut d'une commande",
  "stock.modifie": "Stock ou rupture modifié",
} as const;
export type EventName = keyof typeof EVENTS;

/**
 * Prévient les plateformes connectées (POST JSON signé). Ne bloque jamais
 * l'action qui l'a déclenché : une adresse en panne est notée, pas fatale.
 * Signature : en-tête X-Vertex-Signature = HMAC-SHA256(corps, secret) en hex.
 */
export async function emit(event: EventName, data: unknown) {
  let hooks: { id: number; url: string; secret: string }[] = [];
  try {
    hooks = await q("SELECT id, url, secret FROM webhooks WHERE active AND JSON_CONTAINS(events, JSON_QUOTE($1))", [event]);
  } catch {
    return;
  }
  const body = JSON.stringify({ event, date: new Date().toISOString(), data });
  await Promise.all(
    hooks.map(async (h) => {
      let status: number | null = null;
      let error: string | null = null;
      try {
        const res = await fetch(h.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Vertex-Event": event,
            "X-Vertex-Signature": createHmac("sha256", h.secret).update(body).digest("hex"),
          },
          body,
          signal: AbortSignal.timeout(5000),
        });
        status = res.status;
        if (!res.ok) error = `Réponse ${res.status}`;
      } catch (e) {
        error = (e as Error).message;
      }
      await q("UPDATE webhooks SET last_status = $2, last_error = $3, last_at = now(3) WHERE id = $1", [h.id, status, error]).catch(() => {});
    }),
  );
}
