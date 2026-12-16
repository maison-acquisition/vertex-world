"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createApiKey } from "@/lib/apikeys";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import type { ShippingConfig } from "@/lib/shipping";
import { EVENTS, emit } from "@/lib/webhooks";

const int = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

export async function saveShipping(cfg: ShippingConfig) {
  await requireUser("parametres");
  const clean: ShippingConfig = {
    base_domicile: int(cfg.base_domicile),
    base_stopdesk: int(cfg.base_stopdesk),
    per_km: Math.max(0, Number(cfg.per_km) || 0),
    km: Object.fromEntries(
      Object.entries(cfg.km ?? {})
        .filter(([code, v]) => /^\d{2}$/.test(code) && v !== null && String(v) !== "" && Number.isFinite(Number(v)))
        .map(([code, v]) => [code, int(v)]),
    ),
    rules: (cfg.rules ?? [])
      .map((r) => ({ min_order: int(r.min_order), max_km: r.max_km === null || String(r.max_km) === "" ? null : int(r.max_km), price: int(r.price) }))
      .slice(0, 20),
  };
  await q(
    "INSERT INTO settings (`key`, value, updated_at) VALUES ('livraison', $1, now(3)) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)",
    [JSON.stringify(clean)],
  );
  revalidatePath("/livraisons");
}

export async function newApiKey(name: string, canWrite: boolean) {
  const user = await requireUser("parametres");
  if (!name.trim()) return { error: "Donnez un nom à la clé (ex. le nom du prestataire)." };
  const key = await createApiKey(name.trim().slice(0, 80), canWrite, user.id);
  revalidatePath("/parametres", "layout");
  return { key };
}

export async function revokeApiKey(id: number) {
  await requireUser("parametres");
  await q("UPDATE api_keys SET revoked_at = now(3) WHERE id = $1 AND revoked_at IS NULL", [id]);
  revalidatePath("/parametres", "layout");
}

export async function addWebhook(name: string, url: string, events: string[]) {
  await requireUser("parametres");
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { error: "Adresse illisible." };
  }
  if (u.protocol !== "https:" && u.hostname !== "localhost") return { error: "L'adresse doit commencer par https://" };
  const ev = events.filter((e) => e in EVENTS);
  if (!ev.length) return { error: "Choisissez au moins un évènement." };
  const secret = `whs_${randomBytes(24).toString("base64url")}`;
  await q("INSERT INTO webhooks (name, url, events, secret) VALUES ($1, $2, $3, $4)", [name.trim() || u.hostname, u.toString(), ev, secret]);
  revalidatePath("/parametres", "layout");
  return { secret };
}

export async function deleteWebhook(id: number) {
  await requireUser("parametres");
  await q("DELETE FROM webhooks WHERE id = $1", [id]);
  revalidatePath("/parametres", "layout");
}

/** Envoie un évènement d'essai à toutes les adresses abonnées aux commandes. */
export async function testWebhooks() {
  await requireUser("parametres");
  await emit("commande.creee", { essai: true, numero: "ESSAI-000", total_dzd: 0, articles: [] });
  revalidatePath("/parametres", "layout");
}

export type Coordonnees = {
  email: string;
  phones: string[];
  mapsUrl: string;
  address: { street: string; locality: string; region: string; postalCode: string; country: string; countryName: string };
  hours: { open: string; closed: string[] };
};
export type Reseau = { name: string; handle: string; url: string };

/** Coordonnées et réseaux : repris par la vitrine et la boutique (pied de page, contact, Google). */
export async function saveCoordonnees(c: Coordonnees, reseaux: Reseau[]) {
  await requireUser("parametres");
  const s = (v: unknown) => String(v ?? "").trim();
  if (c.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s(c.email))) return { error: "E-mail invalide." };
  const clean = {
    ...c,
    email: s(c.email),
    phones: c.phones.map((p) => s(p).replace(/[^\d+]/g, "")).filter(Boolean),
    mapsUrl: s(c.mapsUrl),
    address: Object.fromEntries(Object.entries(c.address).map(([k, v]) => [k, s(v)])),
  };
  const nets = reseaux
    .map((r) => ({ name: s(r.name), handle: s(r.handle), url: s(r.url) }))
    .filter((r) => r.name && /^https?:\/\//.test(r.url));
  for (const [key, value] of [["coordonnees", clean], ["reseaux", nets]] as const)
    await q(
      "INSERT INTO settings (`key`, value, updated_at) VALUES ($1, $2, now(3)) ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = VALUES(updated_at)",
      [key, JSON.stringify(value)],
    );
  revalidatePath("/parametres", "layout");
}
