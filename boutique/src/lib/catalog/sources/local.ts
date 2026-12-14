/**
 * Source « catalogue figé » : le fichier extrait de la boutique existante.
 *
 * Aucun appel réseau, tout est rendu à la compilation. C'est la source utilisée
 * quand l'admin VERTEX ne répond pas (repli).
 */

import raw from "@/lib/data/catalog.json";
import type { Catalog, CategoryId, LevelId, Product, Text } from "../types";
import { CATEGORY_IDS, LEVEL_IDS, type MotifTheme } from "../types";

type RawVariant = {
  sku: string;
  /** Absent sur les produits qui n'ont qu'une seule déclinaison. */
  motif: Text | null;
  price: number;
  ages: string[];
  colors: string[];
  images: string[];
};

type RawProduct = {
  ref: string;
  slug: string;
  category: string;
  level: string | null;
  orthopedic: boolean;
  name: Text;
  description: Text;
  price_min: number;
  price_max: number;
  ages: string[];
  colors: string[];
  variants: RawVariant[];
};

/** Libellés de catégories — le fichier ne porte que des identifiants. */
export const CATEGORY_NAMES: Record<(typeof CATEGORY_IDS)[number], Text> = {
  cartables: { fr: "Cartables", en: "Backpacks", ar: "حقائب مدرسية" },
  tabliers: { fr: "Tabliers", en: "School smocks", ar: "مآزر" },
  trousses: { fr: "Trousses", en: "Pencil cases", ar: "مقلمات" },
  "lunch-bags": { fr: "Lunch bags", en: "Lunch bags", ar: "حقائب الوجبات" },
  "jeux-educatifs": { fr: "Jeux éducatifs", en: "Educational games", ar: "ألعاب تعليمية" },
};

const isCategory = (v: string): v is CategoryId =>
  (CATEGORY_IDS as readonly string[]).includes(v);
const isLevel = (v: string | null): v is LevelId =>
  v !== null && (LEVEL_IDS as readonly string[]).includes(v);

/** « sac-a-dos-vs-3001-1.jpg » → « sac-a-dos-vs-3001-1 » (les fichiers sont en .webp). */
const stem = (filename: string) => filename.replace(/\.[a-z0-9]+$/i, "");

/**
 * Les mots qui trahissent un thème. La liste vient du vocabulaire réellement
 * employé dans les 94 motifs du catalogue, pas d'une taxonomie inventée.
 */
const THEME_WORDS: Record<MotifTheme, string[]> = {
  animaux: ["lapin", "chat", "ourson", "papillon", "dinosaure", "licorne", "panda", "ours"],
  espace: ["galaxie", "astronaute", "robot", "console", "espace", "fusée", "planete", "planète"],
  camouflage: ["camouflage", "militaire", "armée"],
  sport: ["basket", "nba", "bolide", "foot", "sport", "voiture", "moto"],
  gourmand: ["donut", "toast", "berlingot", "cupcake", "glace", "bonbon"],
  fleurs: ["fleur", "floral", "papillons", "jardin"],
  uni: ["uni", "chiné", "marbré", "bicolore", "liseré", "classique"],
};

/** Les thèmes portés par un libellé de motif. */
export function themesOf(label: string): MotifTheme[] {
  const text = label.toLowerCase();
  return (Object.keys(THEME_WORDS) as MotifTheme[]).filter((theme) =>
    THEME_WORDS[theme].some((word) => text.includes(word)),
  );
}

function toProduct(p: RawProduct): Product | null {
  if (!isCategory(p.category)) return null;

  const variants = p.variants.map((v) => ({
    sku: v.sku,
    // Un produit à déclinaison unique n'a pas de motif propre : il porte le sien.
    motif: v.motif ?? p.name,
    priceDzd: v.price,
    colors: v.colors ?? [],
    ages: v.ages ?? [],
    images: (v.images ?? []).map(stem),
    outOfStock: false,
  }));

  // Seuls les vrais motifs comptent : ceux qu'on a remplacés par le nom du
  // produit ne disent rien du dessin.
  const motifThemes = [
    ...new Set(p.variants.flatMap((v) => (v.motif ? themesOf(v.motif.fr) : []))),
  ];

  return {
    ref: p.ref,
    slug: p.slug,
    category: p.category,
    level: isLevel(p.level) ? p.level : null,
    orthopedic: Boolean(p.orthopedic),
    name: p.name,
    description: p.description,
    priceMinDzd: p.price_min,
    priceMaxDzd: p.price_max,
    colors: p.colors ?? [],
    ages: p.ages ?? [],
    variants,
    motifThemes,
    images: [...new Set(variants.flatMap((v) => v.images))],
    outOfStock: false,
    // Le catalogue figé ne connaît pas les stocks : rien n'est commandable.
    orderable: false,
  };
}

export function loadLocalCatalog(): Catalog {
  const products = (raw as RawProduct[])
    .map(toProduct)
    .filter((p): p is Product => p !== null && p.images.length > 0);

  const categories = CATEGORY_IDS.map((id) => ({
    id,
    name: CATEGORY_NAMES[id],
    count: products.filter((p) => p.category === id).length,
  })).filter((c) => c.count > 0);

  return { products, categories, commerceEnabled: false, source: "local" };
}
