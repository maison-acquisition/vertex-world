import "server-only";
// Publication différée du contenu des sites (demande du client, 13/12/2026) :
// « Enregistrer » garde un brouillon ; « Publier » le met en ligne une minute
// plus tard, le temps d'annuler. Pas de tâche planifiée : la mise en ligne se
// fait dès que quelqu'un lit le contenu (les sites le relisent chaque minute,
// l'admin à chaque page).
import { one, tx } from "./db";
import type { Site } from "./pages";

export const DELAI_S = 60;

/** Met en ligne les publications arrivées à échéance. */
export async function applyDue() {
  await tx(async (c) => {
    // Lues puis effacées sous verrou (pas de DELETE … RETURNING sur toutes les versions de MariaDB).
    const due = (
      await c.query<{ site: string; requested_at: string }>(
        "SELECT site, requested_at FROM publications WHERE publish_at <= now(3) FOR UPDATE",
      )
    ).rows;
    if (due.length) await c.query("DELETE FROM publications WHERE publish_at <= now(3)");
    for (const d of due)
      await c.query(
        "UPDATE content SET value = draft, draft = NULL, draft_at = NULL, updated_at = now(3) WHERE site = $1 AND draft IS NOT NULL AND draft_at <= $2",
        [d.site, d.requested_at],
      );
  });
}

export type PubState = { drafts: number; publishAt: string | null };

export async function pubState(site: Site): Promise<PubState> {
  await applyDue();
  const r = await one<{ drafts: number; publish_at: string | null }>(
    `SELECT (SELECT count(*) FROM content WHERE site = $1 AND draft IS NOT NULL) AS drafts,
            (SELECT publish_at FROM publications WHERE site = $1) AS publish_at`,
    [site],
  );
  return { drafts: r?.drafts ?? 0, publishAt: r?.publish_at ?? null };
}
