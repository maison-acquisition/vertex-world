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

/** URL canonique du site vitrine. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://vertex-world.com";

/** URL de la boutique en ligne (site séparé). */
export const SHOP_URL =
  process.env.NEXT_PUBLIC_SHOP_URL?.replace(/\/$/, "") ?? "https://vertexworld.online";

/** Chemin localisé : /fr/marque, /ar/marque… */
export function path(locale: Locale, segment = ""): string {
  const clean = segment.replace(/^\/|\/$/g, "");
  return clean ? `/${locale}/${clean}` : `/${locale}`;
}
