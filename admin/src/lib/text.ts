/**
 * Texte traduisible, partagé par l'admin et par les deux sites.
 *
 * règle du projet (11/12/2026) : le client écrit le français, puis ajoute
 * lui-même l'arabe et l'anglais. Tant qu'une traduction manque — ou qu'elle
 * traduit une ANCIENNE version du français — le site affiche le français.
 *
 * `v.fr` monte à chaque modification du français ; une traduction enregistrée
 * prend le numéro du français qu'elle traduit.
 */

export const LANGS = ["fr", "ar", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_LABEL: Record<Lang, string> = { fr: "Français", ar: "Arabe", en: "Anglais" };

export type TText = {
  fr: string;
  ar?: string;
  en?: string;
  v?: Partial<Record<Lang, number>>;
};

export function makeText(fr: string, ar?: string, en?: string): TText {
  const t: TText = { fr, v: { fr: 1 } };
  if (ar) {
    t.ar = ar;
    t.v!.ar = 1;
  }
  if (en) {
    t.en = en;
    t.v!.en = 1;
  }
  return t;
}

/** La traduction est-elle à jour du français actuel ? */
export function isCurrent(t: TText, lang: Exclude<Lang, "fr">): boolean {
  const s = t[lang];
  return Boolean(s && s.trim()) && (t.v?.[lang] ?? 0) === (t.v?.fr ?? 1);
}

/** État d'une traduction, pour l'admin. */
export function status(t: TText, lang: Exclude<Lang, "fr">): "ok" | "manque" | "ancienne" {
  const s = t[lang];
  if (!s || !s.trim()) return "manque";
  return isCurrent(t, lang) ? "ok" : "ancienne";
}

/** Ce que le site affiche dans une langue donnée. */
export function pick(t: TText | null | undefined, lang: string): string {
  if (!t) return "";
  if (lang === "ar" || lang === "en") return isCurrent(t, lang) ? t[lang]! : t.fr;
  return t.fr;
}

/**
 * Enregistre une saisie de l'admin. `prev` est la valeur en base, `next` ce
 * que le formulaire envoie. Le français modifié fait monter `v.fr` ; une
 * traduction modifiée (ou confirmée) prend le numéro du français courant.
 */
export function merge(prev: TText | null, next: { fr: string; ar?: string; en?: string }, confirm: Lang[] = []): TText {
  const p: TText = prev ?? { fr: "", v: { fr: 0 } };
  const v = { ...(p.v ?? { fr: 1 }) };
  const fr = next.fr ?? p.fr;
  if (fr !== p.fr) v.fr = (v.fr ?? 0) + 1;
  const out: TText = { fr, v };
  for (const lang of ["ar", "en"] as const) {
    const before = p[lang] ?? "";
    const after = next[lang] ?? before;
    if (after.trim()) out[lang] = after;
    if (!after.trim()) delete v[lang];
    else if (after !== before || confirm.includes(lang)) v[lang] = v.fr;
  }
  return out;
}
