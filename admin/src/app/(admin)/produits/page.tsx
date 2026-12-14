import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { listProducts } from "@/lib/products";
import { ProductList } from "./ProductList";

export const metadata = { title: "Produits & stock" };

export default async function Page() {
  await requireUser("produits");
  const [products, cats] = await Promise.all([listProducts(), listCategories()]);
  return (
    <>
      <div className="entete">
        <div>
          <h1>Produits &amp; stock</h1>
          <p className="sous">Ce que vous changez ici apparaît sur le site de vente en moins d&apos;une minute.</p>
        </div>
        <div className="actions">
          <Link href="/produits/categories" className="bouton">Catégories</Link>
          <Link href="/produits/nouveau" className="bouton plein">+ Nouveau produit</Link>
        </div>
      </div>
      <ProductList products={products} categories={cats.map((c) => ({ id: c.id, label: c.name.fr }))} />
    </>
  );
}
