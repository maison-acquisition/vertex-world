/**
 * Réception des formulaires des deux sites (contact de la boutique, demande
 * revendeur de la vitrine). Le message est rangé dans « Messages » et une
 * alerte part par e-mail à l'adresse de contact (Paramètres › Coordonnées).
 *
 * Les sites relaient depuis leur serveur ; s'ils n'y arrivent pas, ils
 * ouvrent la messagerie du visiteur : aucun message n'est perdu.
 */
import { exec, one, q } from "@/lib/db";
import { sendMail } from "@/lib/mail";

export const dynamic = "force-dynamic";

const KINDS = { contact: "Message de contact", revendeur: "Demande revendeur" } as const;
const SITES = { vitrine: "site vitrine", boutique: "site de vente" } as const;
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return json({ error: "Message illisible." }, 400);
  // Piège à robots : un champ caché que les humains ne remplissent pas.
  if (typeof b.website === "string" && b.website) return json({ ok: true });
  const kind = b.kind === "revendeur" ? "revendeur" : "contact";
  const site = b.site === "vitrine" ? "vitrine" : "boutique";
  const fields = (b.fields ?? {}) as Record<string, unknown>;
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields).slice(0, 15)) {
    if (/^[a-z_]{1,30}$/i.test(k) && (typeof v === "string" || typeof v === "number")) clean[k] = String(v).trim().slice(0, k === "message" ? 5000 : 300);
  }
  const email = clean.email ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Adresse e-mail invalide." }, 400);
  if (kind === "contact" && !clean.message) return json({ error: "Le message est vide." }, 400);
  // Pas plus de 5 messages en 10 minutes pour une même adresse.
  const recent = await one<{ n: number }>(
    "SELECT count(*) AS n FROM messages WHERE lower(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.email'))) = lower($1) AND created_at > now(3) - INTERVAL 10 MINUTE",
    [email],
  );
  if ((recent?.n ?? 0) >= 5) return json({ error: "Trop de messages d'affilée. Réessayez dans quelques minutes." }, 429);

  const payload = { ...clean, site, langue: typeof b.locale === "string" ? b.locale.slice(0, 2) : "fr" };
  const row = { id: (await exec("INSERT INTO messages (kind, payload) VALUES ($1, $2)", [kind, payload])).insertId };

  // Alerte e-mail (sans bloquer la réponse si l'envoi échoue).
  const to = (await one<{ email: string }>("SELECT JSON_UNQUOTE(JSON_EXTRACT(value, '$.email')) AS email FROM settings WHERE `key` = 'coordonnees'"))?.email || process.env.MAIL_TO;
  if (to) {
    const lignes = Object.entries(clean).filter(([k]) => k !== "message").map(([k, v]) => `${k} : ${v}`);
    const texte = [`${KINDS[kind]} reçu sur le ${SITES[site]}.`, "", ...lignes, ...(clean.message ? ["", clean.message] : []), "", `Retrouvez-le dans l'admin VERTEX › Messages (n° ${row?.id}). Répondre à cet e-mail écrit directement à ${email}.`].join("\n");
    await sendMail(to, `${KINDS[kind]} — ${clean.company || clean.name || clean.contact || email}`, texte, email).catch((e) => console.error("[messages] alerte e-mail non partie :", e));
  }
  return json({ ok: true }, 201);
}
