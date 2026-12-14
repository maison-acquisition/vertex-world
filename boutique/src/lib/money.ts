import type { Locale } from "@/i18n/config";

/**
 * Un prix en dinars algériens. Les montants du catalogue sont entiers
 * (4 900 DA, 720 DA) : pas de décimales à l'écran.
 */
export function formatDzd(amount: number, locale: Locale): string {
  const value = Math.round(amount);
  const formatted = new Intl.NumberFormat(
    locale === "ar" ? "ar-DZ" : locale === "en" ? "en-DZ" : "fr-DZ",
    { maximumFractionDigits: 0 },
  ).format(value);
  return locale === "ar" ? `${formatted} دج` : `${formatted} DA`;
}

/** « 4 900 DA » ou « 720 – 1 200 DA » selon que le produit a plusieurs prix. */
export function formatRange(min: number, max: number, locale: Locale): string {
  if (Math.round(min) === Math.round(max)) return formatDzd(min, locale);
  const from = new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    maximumFractionDigits: 0,
  }).format(Math.round(min));
  return `${from} – ${formatDzd(max, locale)}`;
}
