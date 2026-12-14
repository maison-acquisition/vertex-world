import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { Icon } from "@/components/Icon";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "Nouveau produit" };

export default async function Page() {
  await requireUser("produits");
  return (
    <>
      <div className="entete">
        <div>
          <Link href="/produits" className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}>
            <Icon name="retour" size={14} /> Produits &amp; stock
          </Link>
          <h1>Nouveau produit</h1>
        </div>
      </div>
      <ProductForm categories={(await listCategories()).map((c) => ({ id: c.id, label: c.name.fr }))} />
    </>
  );
}
