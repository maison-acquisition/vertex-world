import { fr, type Dictionary } from "./dictionaries/fr";
import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import type { Locale } from "./config";
import { getAdminContent, overlay } from "@/lib/admin";

const dictionaries: Record<Locale, Dictionary> = { fr, ar, en };

/** Le dictionnaire d'origine, sans l'admin (composants clients, repli). */
export function getStaticDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? fr;
}

/** Le dictionnaire affiché : celui du code, avec par-dessus les textes de l'admin. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const base = getStaticDictionary(locale);
  const admin = await getAdminContent();
  return admin ? overlay(base, admin.texts, locale) : base;
}

export type { Dictionary };
export * from "./config";
