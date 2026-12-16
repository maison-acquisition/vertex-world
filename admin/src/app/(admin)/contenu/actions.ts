"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { exec, one, q } from "@/lib/db";
import { isSite } from "@/lib/pages";
import { DELAI_S } from "@/lib/publish";
import { merge, type Lang, type TText } from "@/lib/text";

export async function saveField(key: string, next: { fr: string; ar?: string; en?: string }, confirm: Lang[] = []) {
  const user = await requireUser("contenu");
  const row = await one<{ value: TText; draft: TText | null; kind: string }>("SELECT value, draft, kind FROM content WHERE `key` = $1", [key]);
  if (!row) return { error: "Champ inconnu." };
  if (!next.fr.trim()) return { error: "Le français ne peut pas être vide : c'est lui qui s'affiche par défaut." };
  // Enregistrer = brouillon : rien ne change sur le site avant « Publier ».
  const value = merge(row.draft ?? row.value, next, confirm);
  await q("UPDATE content SET draft = $2, draft_at = now(3), updated_by = $3 WHERE `key` = $1", [key, value, user.id]);
  revalidatePath("/contenu", "layout");
  return { value };
}

/** Une photo ou vidéo n'a pas de traduction : le même fichier vaut pour les trois langues. */
export async function saveMediaField(key: string, url: string) {
  const user = await requireUser("contenu");
  const row = await one<{ value: TText & { src?: string }; draft: (TText & { src?: string }) | null }>("SELECT value, draft FROM content WHERE `key` = $1 AND kind IN ('image','video')", [key]);
  if (!row) return { error: "Champ inconnu." };
  // `src` = chemin d'origine dans la vitrine : c'est par lui que le site retrouve l'emplacement.
  const value = { ...merge(row.draft ?? row.value, { fr: url }), src: row.value.src };
  await q("UPDATE content SET draft = $2, draft_at = now(3), updated_by = $3 WHERE `key` = $1", [key, value, user.id]);
  revalidatePath("/contenu", "layout");
  return { value };
}

/** Abandonne le brouillon d'un champ : il revient à la version en ligne. */
export async function discardDraft(key: string) {
  await requireUser("contenu");
  const row = await one<{ value: TText }>("SELECT value FROM content WHERE `key` = $1", [key]);
  if (row) await exec("UPDATE content SET draft = NULL, draft_at = NULL WHERE `key` = $1", [key]);
  revalidatePath("/contenu", "layout");
  return row ? { value: row.value } : { error: "Champ inconnu." };
}

/** « Publier » : les brouillons enregistrés jusqu'ici partent en ligne dans une minute. */
export async function requestPublish(site: string) {
  const user = await requireUser("contenu");
  if (!isSite(site)) return { error: "Site inconnu." };
  const n = await one<{ n: number }>("SELECT count(*) n FROM content WHERE site = $1 AND draft IS NOT NULL", [site]);
  if (!n?.n) return { error: "Aucune modification à publier." };
  await exec(
    `INSERT INTO publications (site, requested_at, publish_at, requested_by) VALUES ($1, now(3), now(3) + INTERVAL $2 SECOND, $3)
     ON DUPLICATE KEY UPDATE requested_at = VALUES(requested_at), publish_at = VALUES(publish_at), requested_by = VALUES(requested_by)`,
    [site, DELAI_S, user.id],
  );
  const r = await one<{ publish_at: string }>("SELECT publish_at FROM publications WHERE site = $1", [site]);
  revalidatePath("/contenu", "layout");
  return { publishAt: r!.publish_at };
}

/** Annule une publication pendant la minute d'attente : les brouillons restent. */
export async function cancelPublish(site: string) {
  await requireUser("contenu");
  if (!isSite(site)) return { error: "Site inconnu." };
  await q("DELETE FROM publications WHERE site = $1 AND publish_at > now(3)", [site]);
  revalidatePath("/contenu", "layout");
  return {};
}
