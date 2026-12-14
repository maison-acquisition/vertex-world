import { NextResponse, type NextRequest } from "next/server";

import { orderBlock, type CompteStatut } from "@/lib/order-policy";
import { adminConfigured, applySession, callAdmin } from "@/lib/admin-api";

/**
 * Dépôt d'une commande.
 *
 * Le navigateur n'envoie que des références et des quantités — jamais de prix.
 * L'admin VERTEX recalcule tout à partir de son catalogue : c'est lui qui fait
 * foi sur le total (et sur le stock).
 *
 * Un compte VÉRIFIÉ est obligatoire (décision du client, contre les fausses
 * commandes) : la règle vit dans `lib/order-policy.ts`, la même que le
 * tunnel applique côté navigateur — ici elle est incontournable, et l'admin
 * la vérifie une seconde fois.
 */

const BLOCK_MESSAGES = {
  compte: "Un compte vérifié est nécessaire pour commander.",
  email: "Vérifiez votre adresse e-mail avant de commander.",
  telephone: "Vérifiez votre numéro de téléphone avant de commander.",
} as const;

export async function POST(request: NextRequest) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { error: "La commande en ligne n'est pas encore ouverte." },
      { status: 503 },
    );
  }

  const b = await request.json().catch(() => null);
  if (!b || !Array.isArray(b.lines)) {
    return NextResponse.json({ error: "Panier illisible." }, { status: 400 });
  }

  // Qui commande ? La session est rejouée ; sans compte vérifié, la commande
  // ne part pas — quoi que dise le formulaire.
  const who = await callAdmin("/compte");
  const compte = (who.body as { compte?: CompteStatut | null } | null)?.compte ?? null;
  const block = orderBlock(compte);
  if (block || !compte) {
    const reason = block ?? "compte";
    return NextResponse.json({ error: BLOCK_MESSAGES[reason], block: reason }, { status: 401 });
  }
  const phone = String(b.phone || compte.phone || "").trim();
  if (phone.length < 9) {
    return NextResponse.json({ error: "Un numéro de téléphone est obligatoire." }, { status: 400 });
  }
  // L'adresse complète est exigée dans les deux modes — à domicile comme en
  // point de retrait (décision du client).
  const adresse = String(b.adresse || "").trim();
  if (adresse.length < 5) {
    return NextResponse.json({ error: "L'adresse complète est obligatoire." }, { status: 400 });
  }

  const lines = (b.lines as { ref?: string; sku?: string; qty?: number }[])
    .map((line) => ({
      ref: String(line.ref || ""),
      sku: String(line.sku || ""),
      qty: Math.max(0, Math.round(Number(line.qty) || 0)),
    }))
    .filter((line) => line.ref && line.sku && line.qty);
  if (!lines.length) {
    return NextResponse.json({ error: "Panier vide ou produits inconnus." }, { status: 400 });
  }

  const res = await callAdmin("/commandes", {
    method: "POST",
    body: {
      lines,
      name: String(b.name || compte.name || ""),
      phone,
      wilaya: String(b.wilaya || ""),
      commune: String(b.commune || ""),
      livraison: b.livraison === "stopdesk" ? "stopdesk" : "domicile",
      adresse,
      note: String(b.note || ""),
      promo: String(b.promo || ""),
    },
  });
  await applySession(res.sessionToken);
  return NextResponse.json(res.body, { status: res.status });
}
