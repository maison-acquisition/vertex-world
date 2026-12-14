import "server-only";

/**
 * Envoi des e-mails aux clients de la boutique (code de vérification,
 * confirmation de commande).
 *
 * Par Brevo si BREVO_API_KEY est posée (11/12/2026) ; sinon le
 * message est écrit dans la console du serveur.
 */
/** `replyTo` : à qui répond le destinataire (ex. le visiteur qui a écrit via un formulaire). */
export async function sendMail(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  const key = process.env.BREVO_API_KEY;
  if (!key) {
    console.log(`\n[mail — non envoyé, pas de BREVO_API_KEY] à ${to}\n  ${subject}\n  ${text.replace(/\n/g, "\n  ")}\n`);
    return false;
  }
  // MAIL_FROM : « Nom <adresse> » ou adresse seule — expéditeur vérifié dans Brevo.
  // La clé vit dans l’environnement du serveur, jamais affichée dans l’admin.
  const raw = process.env.MAIL_FROM || "";
  const from = (raw.match(/<([^>]+)>/)?.[1] ?? raw).replace(/^"|"$/g, "").trim() || "ne-pas-repondre@vertex-world.com";
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "VERTEX", email: from },
      replyTo: replyTo ? { email: replyTo } : process.env.MAIL_REPLY_TO ? { email: process.env.MAIL_REPLY_TO } : undefined,
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });
  if (!res.ok) console.error("[mail] Brevo a refusé :", res.status, await res.text());
  return res.ok;
}
