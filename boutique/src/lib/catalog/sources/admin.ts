/**
 * Source « admin VERTEX » : le catalogue saisi dans l'admin du client
 * (Produits & stock). Remplace Verticaal (retiré du projet le 11/12/2026).
 *
 * Règle des langues : une traduction n'est gardée que si elle traduit la
 * version actuelle du français ; sinon la page affiche le français.
 */
import type { Catalog, CategoryId, LevelId, Product, Text } from "../types";
import { CATEGORY_IDS, LEVEL_IDS } from "../types";
import { CATEGORY_NAMES, themesOf } from "./local";

type TText = { fr: string; ar?: string; en?: string; v?: Partial<Record<"fr" | "ar" | "en", number>> };
type AdminVariant = { id: number; sku: string; motif: TText; price_dzd: number; colors: string[]; ages: string[]; images: string[]; out: boolean };
type AdminCategory = { id: string; name: TText };
type AdminProduct = {
  id: number; ref: string; slug: string; category: string; level: string | null; orthopedic: boolean;
  name: TText; description: TText; variants: AdminVariant[];
};

/** Ne garde que les traductions à jour du français. */
export function toText(t: TText): Text {
  const out: Text = { fr: t.fr };
  for (const l of ["ar", "en"] as const) {
    const s = t[l];
    if (s && s.trim() && (t.v?.[l] ?? 0) === (t.v?.fr ?? 1)) out[l] = s;
  }
  return out;
}

const isLevel = (v: string | null): v is LevelId => v !== null && (LEVEL_IDS as readonly string[]).includes(v);

export async function fetchAdminCatalog(baseUrl: string, revalidateSeconds: number): Promise<Catalog> {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/public/catalogue`, {
    next: { revalidate: revalidateSeconds, tags: ["catalogue"] },
  });
  if (!res.ok) throw new Error(`L'admin a répondu ${res.status}`);
  const data = (await res.json()) as { commerce: boolean; categories?: AdminCategory[]; products: AdminProduct[] };
  // Les catégories viennent de l'admin (le client peut en créer) ; à défaut, les cinq d'origine.
  const cats: { id: CategoryId; name: Text }[] = data.categories?.length
    ? data.categories.map((c) => ({ id: c.id, name: toText(c.name) }))
    : CATEGORY_IDS.map((id) => ({ id, name: CATEGORY_NAMES[id] }));
  const isCategory = (v: string) => cats.some((c) => c.id === v);
  if (!Array.isArray(data.products)) throw new Error("Réponse de l'admin illisible");

  const products: Product[] = data.products
    .filter((p) => isCategory(p.category) && p.variants.length)
    .map((p) => {
      const variants = p.variants.map((v) => ({
        sku: v.sku,
        motif: toText(v.motif),
        priceDzd: v.price_dzd,
        colors: v.colors ?? [],
        ages: v.ages ?? [],
        images: v.images,
        outOfStock: v.out,
      }));
      const prices = variants.map((v) => v.priceDzd);
      return {
        ref: p.ref,
        slug: p.slug,
        category: p.category as CategoryId,
        level: isLevel(p.level) ? p.level : null,
        orthopedic: p.orthopedic,
        name: toText(p.name),
        description: toText(p.description),
        priceMinDzd: Math.min(...prices),
        priceMaxDzd: Math.max(...prices),
        colors: [...new Set(variants.flatMap((v) => v.colors))],
        ages: [...new Set(variants.flatMap((v) => v.ages))],
        variants,
        motifThemes: [...new Set(variants.flatMap((v) => themesOf(v.motif.fr)))],
        images: [...new Set(variants.flatMap((v) => v.images))],
        outOfStock: variants.every((v) => v.outOfStock),
        orderable: data.commerce,
      };
    })
    .filter((p) => p.images.length > 0);

  const categories = cats
    .map((c) => ({ ...c, count: products.filter((p) => p.category === c.id).length }))
    .filter((c) => c.count > 0);

  return { products, categories, commerceEnabled: data.commerce, source: "admin" };
}
