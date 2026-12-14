/**
 * Le modèle de catalogue **du site**, indépendant de sa provenance.
 *
 * Aujourd'hui il est rempli par `sources/local.ts` (le catalogue figé, extrait
 * de la boutique existante). Depuis le 11/12/2026 il l'est par `sources/admin.ts`, qui
 * interroge l'admin VERTEX. Les pages ne connaissent que ce
 * modèle : brancher la plateforme ne touchera aucun composant.
 */

import type { Locale } from "@/i18n/config";

/** Un libellé traduit. Le français est toujours présent, il sert de repli. */
export type Text = { fr: string; en?: string; ar?: string };

export function pick(text: Text, locale: Locale): string {
  return text[locale] || text.fr;
}

export const CATEGORY_IDS = [
  "cartables",
  "tabliers",
  "trousses",
  "lunch-bags",
  "jeux-educatifs",
] as const;
/** Les cinq familles d'origine ; l'admin peut en créer d'autres (id libre). */
export type CategoryId = string;

/** Le niveau scolaire est l'axe de choix réel d'un parent, avant la couleur. */
export const LEVEL_IDS = ["creche", "prescolaire", "primaire", "cem", "lycee"] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

export interface Variant {
  /** Référence imprimée sur l'étiquette, ex. « VS-4757-2 ». */
  sku: string;
  /** Le motif est ce qui distingue deux variantes : « Chat rose », « Robot bleu nuit ». */
  motif: Text;
  priceDzd: number;
  colors: string[];
  ages: string[];
  /** Noms de fichiers dans /media/products, sans extension. */
  images: string[];
  outOfStock: boolean;
}

/**
 * Les thèmes de motif. Les 94 motifs du catalogue sont presque tous uniques
 * (« Lapin lilas », « Robot bleu nuit »…) : les lister un par un donnerait un
 * filtre inutilisable. On les regroupe donc par thème, qui est ce qu'un parent
 * cherche vraiment.
 */
export const MOTIF_THEMES = [
  "animaux",
  "espace",
  "camouflage",
  "sport",
  "gourmand",
  "fleurs",
  "uni",
] as const;
export type MotifTheme = (typeof MOTIF_THEMES)[number];

export interface Product {
  ref: string;
  slug: string;
  category: CategoryId;
  level: LevelId | null;
  orthopedic: boolean;
  name: Text;
  description: Text;
  priceMinDzd: number;
  priceMaxDzd: number;
  colors: string[];
  ages: string[];
  variants: Variant[];
  /** Thèmes de motif présents parmi les variantes, sans doublon. */
  motifThemes: MotifTheme[];
  /** Toutes les images du produit, variantes confondues, sans doublon. */
  images: string[];
  outOfStock: boolean;
  /** Commandable en ligne. Faux pour le catalogue figé (repli). */
  orderable: boolean;
}

export interface Category {
  id: CategoryId;
  name: Text;
  /** Nombre de produits publiés dans cette catégorie. */
  count: number;
}

export interface Catalog {
  products: Product[];
  categories: Category[];
  /**
   * Le tunnel de commande est ouvert. Piloté par l'admin VERTEX
   * (`base` = catalogue informatif, `paiement` = commande en ligne).
   */
  commerceEnabled: boolean;
  /** D'où viennent ces données — affiché nulle part, utile au diagnostic. */
  source: "local" | "admin";
}
