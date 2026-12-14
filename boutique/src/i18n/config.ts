export const locales = ["fr", "ar", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

export const localeMeta: Record<
  Locale,
  { label: string; dir: "ltr" | "rtl"; htmlLang: string; ogLocale: string }
> = {
  fr: { label: "Français", dir: "ltr", htmlLang: "fr-DZ", ogLocale: "fr_DZ" },
  ar: { label: "العربية", dir: "rtl", htmlLang: "ar-DZ", ogLocale: "ar_DZ" },
  en: { label: "English", dir: "ltr", htmlLang: "en", ogLocale: "en_US" },
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** URL canonique de la boutique. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ?? "https://vertexworld.online";

/** URL du site vitrine (site séparé). `trim` ôte aussi un BOM glissé dans
 * la variable (cas réel : valeur saisie depuis PowerShell, lien en 404). */
export const VITRINE_URL =
  process.env.NEXT_PUBLIC_VITRINE_URL?.trim().replace(/\/$/, "") ?? "https://vertex-world.com";

/** Chemin localisé : /fr/catalogue, /ar/catalogue… */
export function path(locale: Locale, segment = ""): string {
  const clean = segment.replace(/^\/|\/$/g, "");
  return clean ? `/${locale}/${clean}` : `/${locale}`;
}
