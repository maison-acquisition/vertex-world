/**
 * Textes et photos de la boutique, modifiables dans l'admin VERTEX
 * (« Gestion du site internet › Site de vente »).
 *
 * L'admin fait foi pour le fond ; le design reste dans le code. Si l'admin ne
 * répond pas — ou si `ADMIN_URL` n'est pas posé — la boutique sert ses
 * dictionnaires et ses photos d'origine : jamais de page vide.
 *
 * Langues : l'arabe et l'anglais ne s'affichent que s'ils existent ET
 * traduisent la version actuelle du français ; sinon le français s'affiche.
 */
import { cache } from "react";

export type TText = { fr: string; ar?: string; en?: string; v?: Partial<Record<"fr" | "ar" | "en", number>> };
type Payload = { texts: Record<string, TText>; media: Record<string, string>; settings?: Record<string, unknown> };

const ADMIN_URL = process.env.ADMIN_URL?.replace(/\/$/, "");
/** Une modification dans l'admin apparaît en moins d'une minute. */
const REVALIDATE = Number(process.env.ADMIN_REVALIDATE_SECONDS || 60);

export const getAdminContent = cache(async (): Promise<Payload | null> => {
  if (!ADMIN_URL) return null;
  try {
    const res = await fetch(`${ADMIN_URL}/api/public/boutique/contenu`, { next: { revalidate: REVALIDATE, tags: ["admin"] } });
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

/** L'emplacement d'origine d'une photo (« /media/… ») → le fichier choisi dans l'admin. */
export async function mediaOf(src: string): Promise<string> {
  return (await getAdminContent())?.media[src] ?? src;
}
