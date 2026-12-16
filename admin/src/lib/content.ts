import "server-only";
import { q } from "./db";
import { status, type TText } from "./text";
import type { Site } from "./pages";

export type Field = { key: string; page: string; kind: "text" | "long" | "image" | "video" | "url"; position: number; value: TText; draft: TText | null; updated_at: string };

export async function fieldsOf(site: Site, page: string) {
  return q<Field>("SELECT `key`, page, kind, position, value, draft, updated_at FROM content WHERE site = $1 AND page = $2 ORDER BY position", [site, page]);
}

export async function pageStats(site: Site) {
  const rows = await q<Field>("SELECT `key`, page, kind, coalesce(draft, value) AS value, draft FROM content WHERE site = $1", [site]);
  const out: Record<string, { n: number; aTraduire: number; medias: number; brouillons: number }> = {};
  for (const r of rows) {
    const s = (out[r.page] ??= { n: 0, aTraduire: 0, medias: 0, brouillons: 0 });
    s.n++;
    if (r.draft) s.brouillons++;
    if (r.kind === "image" || r.kind === "video") s.medias++;
    else if (status(r.value, "ar") !== "ok" || status(r.value, "en") !== "ok") s.aTraduire++;
  }
  return out;
}
