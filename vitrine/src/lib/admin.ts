/**
 * Lecture du contenu modifiable depuis l'admin VERTEX.
 *
 * L'admin fait foi pour le fond (textes, photos, vidéos, coordonnées) ; le
 * design reste dans le code. Si l'admin ne répond pas — ou si `ADMIN_URL`
 * n'est pas posé — le site sert ses dictionnaires et ses fichiers d'origine :
 * jamais de page vide.
 *
 * Règle des langues (11/12/2026) : l'arabe et l'anglais ne s'affichent
 * que s'ils existent ET traduisent la version actuelle du français ; sinon le
 * français s'affiche, même sur /ar et /en.
 */
import { cache } from "react";

export type TText = { fr: string; ar?: string; en?: string; v?: Partial<Record<"fr" | "ar" | "en", number>> };
type Payload = { texts: Record<string, TText>; media: Record<string, string>; settings: Record<string, unknown> };

const ADMIN_URL = process.env.ADMIN_URL?.replace(/\/$/, "");
/** Délai de rafraîchissement : une modification dans l'admin apparaît en moins d'une minute. */
export const REVALIDATE = Number(process.env.ADMIN_REVALIDATE_SECONDS || 60);

export const getAdminContent = cache(async (): Promise<Payload | null> => {
  if (!ADMIN_URL) return null;
  try {
    const res = await fetch(`${ADMIN_URL}/api/public/vitrine`, { next: { revalidate: REVALIDATE, tags: ["admin"] } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Payload;
  } catch (error) {
    console.error("[admin] injoignable, contenu d'origine servi :", error);
    return null;
  }
});

export function pick(t: TText, lang: string): string {
  if (lang === "ar" || lang === "en") {
    const s = t[lang];
    if (s && s.trim() && (t.v?.[lang] ?? 0) === (t.v?.fr ?? 1)) return s;
  }
  return t.fr;
}

/** Superpose les textes de l'admin au dictionnaire (mêmes chemins de clés). */
export function overlay<T>(dict: T, texts: Record<string, TText>, lang: string): T {
  const out = structuredClone(dict) as Record<string, unknown>;
  for (const [key, t] of Object.entries(texts)) {
    const path = key.split(".");
    let node: Record<string, unknown> | undefined = out;
    for (const k of path.slice(0, -1)) node = node?.[k] as Record<string, unknown> | undefined;
    const last = path.at(-1)!;
    // On ne crée jamais de clé : un champ que le site ne connaît pas est ignoré.
    if (node && typeof node[last] === "string") node[last] = pick(t, lang);
  }
  return out as T;
}

/** Résout l'emplacement d'origine d'une photo/vidéo vers le fichier choisi dans l'admin. */
export type MediaResolver = ((src: string) => string) & { map: <K extends string>(o: Record<K, string>) => Record<K, string> };

export async function getMedia(): Promise<MediaResolver> {
  const media = (await getAdminContent())?.media ?? {};
  const M = ((src: string) => media[src] ?? src) as MediaResolver;
  M.map = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, M(v as string)])) as typeof o;
  return M;
}

export type Post = { id: number; pinned: boolean; date: string; body: TText; media: { url: string; type: "image" | "video"; width?: number; height?: number }[] };

/** Le fil du blog, publié depuis l'admin. Vide si l'admin ne répond pas. */
export const getPosts = cache(async (): Promise<Post[]> => {
  if (!ADMIN_URL) return [];
  try {
    const res = await fetch(`${ADMIN_URL}/api/public/blog`, { next: { revalidate: REVALIDATE, tags: ["admin", "blog"] } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return ((await res.json()) as { posts: Post[] }).posts;
  } catch (error) {
    console.error("[admin] blog injoignable :", error);
    return [];
  }
});
