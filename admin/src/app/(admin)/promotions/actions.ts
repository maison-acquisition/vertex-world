"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";

export type PromoInput = { code: string; kind: "pourcent" | "montant"; amount: number; starts_at: string; ends_at: string };

/** Un code promo : saisi par le client dans le tunnel de commande, vérifié par l'admin à la commande. */
export async function savePromo(p: PromoInput) {
  await requireUser("promotions");
  const code = p.code.trim().toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { error: "Le code : 3 à 30 lettres ou chiffres, sans espace (ex. RENTREE26)." };
  const amount = Math.round(Number(p.amount) || 0);
  if (amount <= 0) return { error: "La remise doit être supérieure à 0." };
  if (p.kind === "pourcent" && amount > 90) return { error: "Une remise en pourcentage ne dépasse pas 90 %." };
  const starts = p.starts_at ? new Date(p.starts_at) : null;
  const ends = p.ends_at ? new Date(p.ends_at + "T23:59:59") : null;
  if (starts && ends && ends < starts) return { error: "La date de fin est avant la date de début." };
  try {
    await q("INSERT INTO promos (code, kind, amount, starts_at, ends_at) VALUES ($1, $2, $3, $4, $5)", [code, p.kind, amount, starts, ends]);
  } catch {
    return { error: `Le code ${code} existe déjà.` };
  }
  revalidatePath("/promotions");
  return { ok: true };
}

export async function togglePromo(id: number, active: boolean) {
  await requireUser("promotions");
  await q("UPDATE promos SET active = $2 WHERE id = $1", [id, active]);
  revalidatePath("/promotions");
}

/** Un code déjà utilisé reste visible sur les commandes passées : on ne supprime que les codes jamais servis. */
export async function deletePromo(id: number) {
  await requireUser("promotions");
  const r = await q<{ id: number }>("DELETE FROM promos WHERE id = $1 AND uses = 0 RETURNING id", [id]);
  revalidatePath("/promotions");
  return r.length ? { ok: true } : { error: "Ce code a déjà servi : désactivez-le plutôt (les commandes passées le gardent)." };
}
