/**
 * Point d'entrée unique du catalogue.
 *
 * Les pages appellent `getCatalog()` sans savoir d'où viennent les données.
 * Depuis le 11/12/2026 la source est l'admin VERTEX (`ADMIN_URL`) — Verticaal
 * est retiré du projet. Un produit ajouté, masqué, un prix ou une rupture
 * changés dans l'admin apparaissent ici au prochain rafraîchissement
 * (CATALOG_REVALIDATE_SECONDS, 60 s par défaut), sans republier la boutique.
 * Si l'admin ne répond pas, on sert le catalogue figé plutôt qu'une boutique vide.
 */

import { cache } from "react";
import { loadLocalCatalog } from "./sources/local";
import { fetchAdminCatalog } from "./sources/admin";
import type { Catalog, CategoryId, LevelId, Product } from "./types";

export * from "./types";

const ADMIN_URL = process.env.ADMIN_URL;
const REVALIDATE = Number(process.env.CATALOG_REVALIDATE_SECONDS || 60);

export const getCatalog = cache(async (): Promise<Catalog> => {
  if (ADMIN_URL) {
    try {
      return await fetchAdminCatalog(ADMIN_URL, REVALIDATE);
    } catch (error) {
      console.error("[catalogue] admin injoignable, repli sur le catalogue figé :", error);
    }
  }
  return loadLocalCatalog();
});

export async function getProducts(): Promise<Product[]> {
  return (await getCatalog()).products;
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  return (await getCatalog()).products.find((p) => p.slug === slug);
}

export async function getCategories() {
  return (await getCatalog()).categories;
}

/** Les produits d'une catégorie, les moins chers d'abord. */
export async function getByCategory(category: CategoryId): Promise<Product[]> {
  return (await getProducts())
    .filter((p) => p.category === category)
    .sort((a, b) => a.priceMinDzd - b.priceMinDzd);
}

/** Les niveaux scolaires réellement représentés, dans l'ordre de la scolarité. */
export async function getLevelsInUse(): Promise<LevelId[]> {
  const products = await getProducts();
  const order: LevelId[] = ["creche", "prescolaire", "primaire", "cem", "lycee"];
  return order.filter((level) => products.some((p) => p.level === level));
}

/**
 * Une sélection stable pour la page d'accueil : les produits qui ont le plus
 * de visuels, donc ceux qui se présentent le mieux.
 */
export async function getHighlights(count: number): Promise<Product[]> {
  return [...(await getProducts())]
    .sort((a, b) => b.images.length - a.images.length || a.ref.localeCompare(b.ref))
    .slice(0, count);
}

/**
 * Les « plus vendus ».
 *
 * Le catalogue ne porte aucun chiffre de vente : cette sélection est une
 * hypothèse, pas une mesure. On prend les modèles les mieux photographiés en
 * tournant sur les familles, pour ne pas aligner dix cartables. Le jour où
 * Verticaal remontera les ventes réelles, cette fonction lira ce chiffre.
 */
export async function getBestSellers(count: number): Promise<Product[]> {
  const byCategory = new Map<CategoryId, Product[]>();
  for (const product of await getProducts()) {
    const list = byCategory.get(product.category) ?? [];
    list.push(product);
    byCategory.set(product.category, list);
  }
  for (const list of byCategory.values()) {
    list.sort((a, b) => b.images.length - a.images.length || a.ref.localeCompare(b.ref));
  }

  const picked: Product[] = [];
  const families = [...byCategory.keys()];
  for (let round = 0; picked.length < count && round < 12; round += 1) {
    for (const family of families) {
      const product = byCategory.get(family)?.[round];
      if (product && picked.length < count) picked.push(product);
    }
  }
  return picked;
}
