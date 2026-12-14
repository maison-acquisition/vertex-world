import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getProduct } from "@/lib/products";
import { Icon } from "@/components/Icon";
import { ProductForm } from "../ProductForm";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("produits");
  const id = Number((await params).id);
  const product = Number.isInteger(id) ? await getProduct(id) : null;
  if (!product) notFound();
  return (
    <>
      <div className="entete">
        <div>
          <Link href="/produits" className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}>
            <Icon name="retour" size={14} /> Produits &amp; stock
          </Link>
          <h1>{product.name.fr}</h1>
          <p className="sous">{product.ref}</p>
        </div>
      </div>
      <ProductForm product={product} categories={(await listCategories()).map((c) => ({ id: c.id, label: c.name.fr }))} />
    </>
  );
}
