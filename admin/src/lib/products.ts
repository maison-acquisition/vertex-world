import "server-only";
import { one, q } from "./db";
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

const SELECT = `SELECT p.*, coalesce(
  (SELECT json_agg(v ORDER BY v.position, v.id) FROM variants v WHERE v.product_id = p.id), '[]') AS variants
  FROM products p`;

export async function listProducts() {
  return q<Product>(`${SELECT} ORDER BY p.position, p.id`);
}

export async function getProduct(id: number) {
  return one<Product>(`${SELECT} WHERE p.id = $1`, [id]);
}

/** Une variante est en rupture si on la déclare telle, ou si son stock suivi est à zéro. */
export const isOut = (v: Pick<Variant, "out_of_stock" | "stock">) => v.out_of_stock || (v.stock !== null && v.stock <= 0);
