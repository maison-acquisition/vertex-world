"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { LEVELS } from "@/lib/catalog";
import { inList, isDuplicate, one, q, tx } from "@/lib/db";
import { emit } from "@/lib/webhooks";
import { merge, type TText } from "@/lib/text";

type In = { fr: string; ar?: string; en?: string };
export type VariantInput = {
  id?: number;
  sku: string;
  motif: In;
  price_dzd: number;
  /** Stock saisi (null = non suivi). */
  stock: number | null;
  /** Stock affiché quand la fiche a été ouverte : s'il n'a pas été retouché, les ventes faites entre-temps sont gardées. */
  stock_base?: number | null;
  /** Arrivage à ajouter. */
  stock_add?: number;
  out_of_stock: boolean;
  images: string[];
};
export type ProductInput = {
  id?: number;
  ref: string;
  category: string;
  level: string | null;
  orthopedic: boolean;
  hidden: boolean;
  name: In;
  description: In;
  variants: VariantInput[];
};

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function saveProduct(input: ProductInput): Promise<{ id?: number; error?: string; stocks?: Record<string, number | null> }> {
  await requireUser("produits");
  const ref = input.ref.trim().toUpperCase();
  if (!ref) return { error: "La référence est obligatoire." };
  if (!input.name.fr.trim()) return { error: "Le nom en français est obligatoire." };
  if (!(await one("SELECT 1 FROM categories WHERE id = $1", [input.category]))) return { error: "Choisissez une catégorie." };
  if (input.level && !LEVELS.some((l) => l.id === input.level)) return { error: "Niveau inconnu." };
  if (!input.variants.length) return { error: "Il faut au moins une variante (un prix)." };
  const skus = input.variants.map((v) => v.sku.trim().toUpperCase());
  if (skus.some((s) => !s)) return { error: "Chaque variante a besoin d'une référence (SKU)." };
  if (new Set(skus).size !== skus.length) return { error: "Deux variantes ont la même référence." };
  for (const v of input.variants) {
    if (!Number.isInteger(v.price_dzd) || v.price_dzd < 0) return { error: `Prix invalide pour ${v.sku}.` };
    if (v.stock !== null && (!Number.isInteger(v.stock) || v.stock < 0)) return { error: `Stock invalide pour ${v.sku}.` };
    if (v.stock_add !== undefined && (!Number.isInteger(v.stock_add) || v.stock_add < 0 || v.stock_add > 1_000_000)) return { error: `Arrivage invalide pour ${v.sku}.` };
  }

  try {
    const id = await tx(async (c) => {
      let pid = input.id;
      const prev = pid
        ? (await c.query<{ name: TText; description: TText }>("SELECT name, description FROM products WHERE id = $1", [pid])).rows[0]
        : null;
      if (pid && !prev) throw new Error("Produit introuvable.");
      const name = merge(prev?.name ?? null, input.name);
      const description = merge(prev?.description ?? null, { ...input.description, fr: input.description.fr ?? "" });
      if (pid) {
        await c.query(
          `UPDATE products SET ref=$2, category=$3, level=$4, orthopedic=$5, hidden=$6, name=$7, description=$8, updated_at=now(3) WHERE id=$1`,
          [pid, ref, input.category, input.level, input.orthopedic, input.hidden, name, description],
        );
      } else {
        let slug = slugify(`${input.name.fr} ${ref}`);
        if ((await c.query("SELECT 1 FROM products WHERE slug = $1", [slug])).rowCount) slug += "-" + Date.now().toString(36);
        // MariaDB refuse de lire la table qu'on remplit dans le même INSERT : rang calculé avant.
        const last = (await c.query<{ n: number }>("SELECT coalesce(max(position), 0) AS n FROM products")).rows[0].n;
        pid = (
          await c.query(
            `INSERT INTO products (ref, slug, category, level, orthopedic, hidden, name, description, position)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [ref, slug, input.category, input.level, input.orthopedic, input.hidden, name, description, last + 1],
          )
        ).insertId;
      }

      const existing = (await c.query<{ id: number; motif: TText }>("SELECT id, motif FROM variants WHERE product_id = $1", [pid])).rows;
      const keep = new Set<number>();
      for (const [i, v] of input.variants.entries()) {
        const old = v.id ? existing.find((e) => e.id === v.id) : undefined;
        const motif = merge(old?.motif ?? null, v.motif.fr.trim() ? v.motif : { ...v.motif, fr: input.name.fr });
        const images = v.images.filter((s) => typeof s === "string" && s.length < 300).slice(0, 12);
        const add = v.stock === null ? 0 : (v.stock_add ?? 0);
        const vals = [v.sku.trim().toUpperCase(), motif, v.price_dzd, v.stock === null ? null : v.stock + add, v.out_of_stock, images, i];
        if (old) {
          keep.add(old.id);
          // Stock non retouché : on garde le stock réel (des ventes ont pu passer) et on ajoute l'arrivage.
          await c.query(
            `UPDATE variants SET sku=$2, motif=$3, price_dzd=$4,
               stock = CASE WHEN $5 IS NULL THEN NULL
                            WHEN $9 <=> $10 AND stock IS NOT NULL THEN greatest(0, stock + $11)
                            ELSE $5 END,
               out_of_stock=$6, images=$7, position=$8 WHERE id=$1`,
            [old.id, ...vals, v.stock, v.stock_base ?? null, add],
          );
        } else {
          const r = await c.query(
            "INSERT INTO variants (product_id, sku, motif, price_dzd, stock, out_of_stock, images, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
            [pid, ...vals],
          );
          keep.add(r.insertId);
        }
      }
      const gone = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
      if (gone.length) await c.query(`DELETE FROM variants WHERE id IN ${inList(gone.length)}`, gone);
      return pid!;
    });
    revalidatePath("/produits");
    const variantes = await q<{ sku: string; stock: number | null }>("SELECT sku, stock, out_of_stock AS rupture, price_dzd AS prix_dzd FROM variants WHERE product_id = $1 ORDER BY position", [id]);
    await emit("stock.modifie", { produit_id: id, variantes });
    return { id, stocks: Object.fromEntries(variantes.map((v) => [v.sku, v.stock])) };
  } catch (e) {
    const msg = isDuplicate(e) ? "Cette référence existe déjà sur un autre produit." : (e as Error).message;
    return { error: msg };
  }
}
