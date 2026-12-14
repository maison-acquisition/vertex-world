// Catalogue lu par le site de vente. Les produits masqués n'en sortent pas ;
// une rupture reste visible (badge côté site).
import { q } from "@/lib/db";
import type { Product } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = process.env.ADMIN_PUBLIC_URL || new URL(req.url).origin;
  const abs = (s: string) => (s.startsWith("/uploads/") ? origin + s : s);
  const products = await q<Product>(
    `SELECT p.id, p.ref, p.slug, p.category, p.level, p.orthopedic, p.name, p.description,
            json_agg(v ORDER BY v.position, v.id) AS variants
     FROM products p JOIN variants v ON v.product_id = p.id
     WHERE NOT p.hidden GROUP BY p.id ORDER BY p.position, p.id`,
  );
  // Les catégories, dans l'ordre choisi dans l'admin (une catégorie peut être créée par le client).
  const categories = await q<{ id: string; name: unknown }>("SELECT id, name FROM categories ORDER BY position, id");
  return Response.json(
    {
      commerce: true,
      categories,
      products: products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => ({
          id: v.id, sku: v.sku, motif: v.motif, price_dzd: v.price_dzd, colors: v.colors, ages: v.ages,
          images: v.images.map(abs), out: v.out_of_stock || (v.stock !== null && v.stock <= 0),
        })),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
