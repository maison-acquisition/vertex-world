import "server-only";
import { q } from "./db";
import type { TText } from "./text";

export type Category = { id: string; name: TText; position: number; products: number };

/** Les catégories de produits, dans l'ordre du site, avec leur nombre de produits. */
export async function listCategories() {
  return q<Category>(
    `SELECT c.id, c.name, c.position, (SELECT count(*)::int FROM products p WHERE p.category = c.id) AS products
     FROM categories c ORDER BY c.position, c.id`,
  );
}
