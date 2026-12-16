"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { one, q, tx } from "@/lib/db";
import { merge, type TText } from "@/lib/text";

type In = { fr: string; ar?: string; en?: string };
const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

function done() {
  revalidatePath("/produits", "layout");
}

export async function createCategory(name: In) {
  await requireUser("categories");
  const fr = name.fr.trim();
  if (!fr) return { error: "Le nom en français est obligatoire." };
  const id = slugify(fr);
  if (!id) return { error: "Nom illisible : utilisez des lettres." };
  if (await one("SELECT 1 FROM categories WHERE id = $1 OR lower(JSON_UNQUOTE(JSON_EXTRACT(name, '$.fr'))) = lower($2)", [id, fr])) return { error: "Cette catégorie existe déjà." };
  const last = (await one<{ n: number }>("SELECT coalesce(max(position), 0) AS n FROM categories"))?.n ?? 0;
  await q("INSERT INTO categories (id, name, position) VALUES ($1, $2, $3)", [
    id,
    merge(null, { fr, ar: name.ar?.trim(), en: name.en?.trim() }),
    last + 1,
  ]);
  done();
  return { id };
}

export async function renameCategory(id: string, name: In) {
  await requireUser("categories");
  if (!name.fr.trim()) return { error: "Le nom en français est obligatoire." };
  const row = await one<{ name: TText }>("SELECT name FROM categories WHERE id = $1", [id]);
  if (!row) return { error: "Catégorie introuvable." };
  await q("UPDATE categories SET name = $2 WHERE id = $1", [id, merge(row.name, { fr: name.fr.trim(), ar: name.ar ?? "", en: name.en ?? "" })]);
  done();
  return {};
}

export async function moveCategory(id: string, dir: -1 | 1) {
  await requireUser("categories");
  await tx(async (c) => {
    const all = (await c.query<{ id: string }>("SELECT id FROM categories ORDER BY position, id")).rows.map((r) => r.id);
    const i = all.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    for (const [k, cid] of all.entries()) await c.query("UPDATE categories SET position = $2 WHERE id = $1", [cid, k + 1]);
  });
  done();
  return {};
}

export async function deleteCategory(id: string) {
  await requireUser("categories");
  const n = await one<{ n: number }>("SELECT count(*) n FROM products WHERE category = $1", [id]);
  if (n?.n) return { error: `Impossible : ${n.n} produit${n.n > 1 ? "s sont" : " est"} encore dans cette catégorie. Déplacez-les d'abord.` };
  await q("DELETE FROM categories WHERE id = $1", [id]);
  done();
  return {};
}
