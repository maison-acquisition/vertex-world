/**
 * API des clients du site de vente : comptes, vérification d'e-mail, commande.
 *
 * Même contrat que l'API de l'ancienne plateforme qu'elle remplace (11/12/2026), pour que
 * la boutique ne change que son adresse. Le navigateur ne l'appelle jamais
 * directement : la boutique relaie depuis son serveur et re-pose le cookie
 * `vx_client` sur son propre domaine.
 */
import { createHash, randomBytes, randomInt } from "node:crypto";
import { checkPassword, hashPassword } from "@/lib/auth";
import { isDuplicate, one, q } from "@/lib/db";
import { withItems } from "@/lib/order-queries";
import { sendMail } from "@/lib/mail";
import { createOrder } from "@/lib/orders";
import { computeShipping, shippingConfig } from "@/lib/shipping";
import { BLOCKED_MSG, clearFailures, isBlocked, recordFailure } from "@/lib/throttle";
import { applyDue } from "@/lib/publish";

export const dynamic = "force-dynamic";

const COOKIE = "vx_client";
const DAYS = 30;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

type Customer = { id: number; email: string; name: string; phone: string | null; verified: boolean };
const publicCustomer = (c: Customer) => ({
  id: c.id, email: c.email, name: c.name, phone: c.phone ?? "", opt_in: false,
  email_verifie: c.verified, telephone_verifie: false,
});

function json(body: unknown, status = 200, cookie?: string | null) {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  if (cookie !== undefined)
    headers.append(
      "Set-Cookie",
      cookie === null
        ? `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
        : `${COOKIE}=${cookie}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; SameSite=Lax`,
    );
  return new Response(JSON.stringify(body), { status, headers });
}

async function current(req: Request): Promise<Customer | null> {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  return one<Customer>(
    `SELECT c.id, c.email, c.name, c.phone, c.verified FROM customer_sessions s JOIN customers c ON c.id = s.customer_id
     WHERE s.token_hash = $1 AND s.expires_at > now(3)`,
    [sha(decodeURIComponent(m[1]))],
  );
}

async function openSession(customerId: number) {
  const token = randomBytes(32).toString("base64url");
  await q("INSERT INTO customer_sessions (token_hash, customer_id, expires_at) VALUES ($1, $2, now(3) + INTERVAL $3 DAY)", [
    sha(token), customerId, DAYS,
  ]);
  return token;
}

const ETAT = (s: string) => (s === "annulee" ? "annulee" : s === "livree" ? "livree" : "en_cours");

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (path === "livraison") {
    // Estimation affichée dans le tunnel ; la commande recalcule de toute façon.
    const u = new URL(req.url);
    const r = computeShipping(await shippingConfig(), Number(u.searchParams.get("total")) || 0, u.searchParams.get("wilaya") || "", u.searchParams.get("mode") === "stopdesk" ? "stopdesk" : "domicile");
    return json({ prix_dzd: r.price });
  }
  if (path === "promo") {
    // Aperçu de la remise dans le tunnel ; la commande revérifie le code de toute façon.
    const u = new URL(req.url);
    const code = (u.searchParams.get("code") || "").trim();
    const total = Math.max(0, Number(u.searchParams.get("total")) || 0);
    const p = code
      ? await one<{ code: string; kind: string; amount: number }>(
          `SELECT code, kind, amount FROM promos WHERE upper(code) = upper($1) AND active
           AND (starts_at IS NULL OR starts_at <= now(3)) AND (ends_at IS NULL OR ends_at > now(3))`,
          [code],
        )
      : null;
    if (!p) return json({ error: "Code promo inconnu ou expiré." }, 404);
    const remise = Math.min(total, p.kind === "pourcent" ? Math.round((total * p.amount) / 100) : p.amount);
    return json({ code: p.code, remise_dzd: remise });
  }
  if (path === "contenu") {
    // Textes et photos du site de vente modifiés dans l'admin (clés sans le préfixe « b: »).
    const origin = process.env.ADMIN_PUBLIC_URL || new URL(req.url).origin;
    await applyDue(); // les publications dont la minute d'attente est passée
    const rows = await q<{ key: string; kind: string; value: { fr: string; src?: string } }>("SELECT `key`, kind, value FROM content WHERE site = 'boutique'");
    const texts: Record<string, unknown> = {};
    const media: Record<string, string> = {};
    for (const r of rows) {
      if (r.kind === "image" || r.kind === "video") {
        if (r.value.src) media[r.value.src] = r.value.fr.startsWith("/uploads/") ? origin + r.value.fr : r.value.fr;
      } else texts[r.key.replace(/^b:/, "")] = r.value;
    }
    // Coordonnées et réseaux : les mêmes que la vitrine (Paramètres).
    const settings = await q<{ key: string; value: unknown }>("SELECT `key`, value FROM settings WHERE `key` IN ('coordonnees', 'reseaux')");
    return json({ texts, media, settings: Object.fromEntries(settings.map((s) => [s.key, s.value])) });
  }
  if (path !== "compte") return json({ error: "Route inconnue." }, 404);
  const c = await current(req);
  if (!c) return json({ compte: null });
  const orders = (await withItems(
    await q<{ id: number; number: string; created_at: string; total_dzd: number; status: string; wilaya: string; commune: string; delivery: string }>(
      `SELECT o.id, o.number, o.created_at, o.total_dzd, o.status, o.wilaya, o.commune, o.delivery
       FROM orders o WHERE o.customer_id = $1 ORDER BY o.created_at DESC LIMIT 50`,
      [c.id],
    ),
    "i.label, i.qty, i.unit_dzd",
  )) as unknown as { number: string; created_at: string; total_dzd: number; status: string; wilaya: string; commune: string; delivery: string; items: { label: string; qty: number; unit_dzd: number }[] | null }[];
  return json({
    compte: publicCustomer(c),
    // Le détail de préparation n'est pas exposé : un état grossier suffit au client.
    commandes: orders.map((o) => ({
      number: o.number,
      created_at: o.created_at,
      total_cents: o.total_dzd * 100,
      mode: "livraison",
      items: (o.items ?? []).map((i) => ({ label: i.label, qty: i.qty, unit_cents: i.unit_dzd * 100 })),
      etat: ETAT(o.status),
      paiement: o.status === "livree" ? "paye" : "a_la_livraison",
      livraison: { wilaya: o.wilaya, commune: o.commune, mode: o.delivery },
    })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const str = (k: string) => String(b[k] ?? "").trim();

  if (path === "compte/inscription") {
    const email = str("email").toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "E-mail invalide." }, 400);
    if (String(b.password ?? "").length < 8) return json({ error: "Mot de passe : 8 caractères minimum." }, 400);
    try {
      await q("INSERT INTO customers (email, name, phone, password_hash) VALUES ($1,$2,$3,$4)", [
        email, str("name"), str("phone") || null, hashPassword(String(b.password)),
      ]);
      const c = await one<Customer>("SELECT id, email, name, phone, verified FROM customers WHERE email = $1", [email]);
      return json({ compte: publicCustomer(c!) }, 201, await openSession(c!.id));
    } catch (e) {
      return json({ error: isDuplicate(e) ? "Un compte existe déjà avec cet e-mail." : "Inscription impossible." }, 400);
    }
  }

  if (path === "compte/connexion") {
    const key = `client:${str("email").toLowerCase()}`;
    if (await isBlocked(key)) return json({ error: BLOCKED_MSG }, 429);
    const c = await one<Customer & { password_hash: string }>("SELECT * FROM customers WHERE email = $1", [str("email").toLowerCase()]);
    if (!c || !checkPassword(String(b.password ?? ""), c.password_hash)) {
      await recordFailure(key);
      return json({ error: "Identifiants incorrects." }, 401);
    }
    await clearFailures(key);
    return json({ compte: publicCustomer(c) }, 200, await openSession(c.id));
  }

  if (path === "compte/deconnexion") {
    const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
    if (m) await q("DELETE FROM customer_sessions WHERE token_hash = $1", [sha(decodeURIComponent(m[1]))]);
    return json({ ok: true }, 200, null);
  }

  const c = await current(req);

  if (path === "compte/verification/envoyer") {
    if (!c) return json({ error: "Connectez-vous d'abord." }, 401);
    if (c.verified) return json({ ok: true, deja: true });
    const row = await one<{ verify_sent: number; verify_window_at: string | null }>("SELECT verify_sent, verify_window_at FROM customers WHERE id = $1", [c.id]);
    const inHour = row?.verify_window_at && Date.now() - new Date(row.verify_window_at).getTime() < 3600_000;
    const sent = inHour ? row!.verify_sent : 0;
    if (sent >= 3) return json({ error: "Trop d'envois. Réessayez dans une heure." }, 429);
    const code = String(randomInt(100000, 1000000));
    await q(
      `UPDATE customers SET verify_code_hash = $2, verify_expires_at = now(3) + INTERVAL 15 MINUTE,
       verify_sent = $3, verify_window_at = CASE WHEN $4 THEN verify_window_at ELSE now(3) END WHERE id = $1`,
      [c.id, hashPassword(code), sent + 1, Boolean(inHour)],
    );
    await sendMail(c.email, `Votre code VERTEX : ${code}`, `Bonjour ${c.name || ""},\n\nVotre code de vérification : ${code}\nIl est valable 15 minutes.\n\nVERTEX`);
    return json({ ok: true });
  }

  if (path === "compte/verification/confirmer") {
    if (!c) return json({ error: "Connectez-vous d'abord." }, 401);
    if (c.verified) return json({ ok: true, compte: publicCustomer(c) });
    const code = str("code");
    if (!/^\d{6}$/.test(code)) return json({ error: "Code à six chiffres attendu." }, 400);
    const row = await one<{ verify_code_hash: string | null; expired: boolean }>(
      "SELECT verify_code_hash, (verify_expires_at IS NULL OR verify_expires_at < now(3)) AS expired FROM customers WHERE id = $1",
      [c.id],
    );
    if (!row?.verify_code_hash || row.expired) return json({ error: "Code expiré. Demandez un nouvel envoi." }, 400);
    const key = `verif:${c.id}`;
    if (!checkPassword(code, row.verify_code_hash)) {
      await recordFailure(key);
      // 5 codes faux : ce code ne vaut plus rien, il faut en redemander un.
      if (await isBlocked(key, 5)) {
        await q("UPDATE customers SET verify_code_hash = NULL WHERE id = $1", [c.id]);
        await clearFailures(key);
        return json({ error: "Trop de codes faux. Demandez un nouvel envoi." }, 429);
      }
      return json({ error: "Code incorrect." }, 400);
    }
    await clearFailures(key);
    await q("UPDATE customers SET verified = true, verify_code_hash = NULL, verify_expires_at = NULL WHERE id = $1", [c.id]);
    const u = await one<Customer>("SELECT id, email, name, phone, verified FROM customers WHERE id = $1", [c.id]);
    return json({ ok: true, compte: publicCustomer(u!) });
  }

  if (path === "commandes") {
    // Règle du client (04/09/2026) : un compte vérifié pour commander.
    if (!c || !c.verified) return json({ error: "Un compte vérifié est nécessaire pour commander." }, 401);
    const lines = Array.isArray(b.lines) ? (b.lines as { ref: string; sku: string; qty: number }[]) : [];
    const phone = str("phone") || c.phone || "";
    if (phone.replace(/\D/g, "").length < 9) return json({ error: "Un numéro de téléphone est obligatoire." }, 400);
    if (str("adresse").length < 5) return json({ error: "L'adresse complète est obligatoire." }, 400);
    if (!str("wilaya") || !str("commune")) return json({ error: "Wilaya et commune sont obligatoires." }, 400);
    const r = await createOrder({
      lines: lines.map((l) => ({ ref: String(l.ref ?? ""), sku: String(l.sku ?? ""), qty: Number(l.qty) })),
      customerId: c.id,
      name: str("name") || c.name,
      phone,
      email: c.email,
      wilaya: str("wilaya"),
      commune: str("commune"),
      delivery: b.livraison === "stopdesk" ? "stopdesk" : "domicile",
      address: str("adresse"),
      note: str("note"),
      promo: str("promo"),
    });
    if (!r.ok) return json({ error: r.error }, 400);
    const lignes = r.items.map((i) => `  ${i.qty} × ${i.label} — ${(i.unit * i.qty).toLocaleString("fr-FR")} DA`).join("\n");
    await sendMail(
      c.email,
      `Commande VERTEX ${r.number} reçue`,
      `Bonjour ${c.name || ""},\n\nNous avons bien reçu votre commande ${r.number} :\n${lignes}\n\n${r.shipping ? `Livraison : ${r.shipping.toLocaleString("fr-FR")} DA
` : ""}Total : ${r.total.toLocaleString("fr-FR")} DA, à régler à la livraison.\nNous vous appelons pour la confirmer.\n\nVERTEX`,
    );
    return json({ ok: true, numero: r.number, total_cents: r.total * 100, livraison_cents: r.shipping * 100, paiement: "livraison" }, 201);
  }

  return json({ error: "Route inconnue." }, 404);
}
