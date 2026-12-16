import "server-only";
import { inList, one, q } from "./db";
import type { TText } from "./text";

export type Variant = {
  id: number;
  sku: string;
  motif: TText;
  price_dzd: number;
  colors: string[];
  ages: string[];
  images: string[];
  stock: number | null;
  out_of_stock: boolean;
  position: number;
};

export type Product = {
  id: number;
  ref: string;
  slug: string;
  category: string;
  level: string | null;
  orthopedic: boolean;
  name: TText;
  description: TText;
  hidden: boolean;
  position: number;
  variants: Variant[];
};

/** Les variantes de ces produits, rangées sous chacun (remplace json_agg de PostgreSQL). */
export async function withVariants<P extends { id: number }>(products: P[]): Promise<(P & { variants: Variant[] })[]> {
  const ids = products.map((p) => p.id);
  const rows = ids.length
    ? await q<Variant & { product_id: number }>(
        `SELECT * FROM variants WHERE product_id IN ${inList(ids.length)} ORDER BY position, id`,
        ids,
      )
    : [];
  const by = new Map<number, Variant[]>();
  for (const v of rows) {
    const list = by.get(v.product_id) ?? [];
    list.push(v);
    by.set(v.product_id, list);
  }
  return products.map((p) => ({ ...p, variants: by.get(p.id) ?? [] }));
}

export async function listProducts() {
  return withVariants(await q<Omit<Product, "variants">>("SELECT * FROM products ORDER BY position, id")) as Promise<Product[]>;
}

export async function getProduct(id: number) {
  const p = await one<Omit<Product, "variants">>("SELECT * FROM products WHERE id = $1", [id]);
  return p ? ((await withVariants([p]))[0] as Product) : null;
}

/** Une variante est en rupture si on la déclare telle, ou si son stock suivi est à zéro. */
export const isOut = (v: Pick<Variant, "out_of_stock" | "stock">) => v.out_of_stock || (v.stock !== null && v.stock <= 0);
