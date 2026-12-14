import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { Icon } from "@/components/Icon";
import { CategoryList, NewCategory } from "./CategoryViews";

export const metadata = { title: "Catégories" };

export default async function Page() {
  await requireUser("categories");
  const cats = await listCategories();
  return (
    <>
      <div className="entete">
        <div>
          <Link href="/produits" className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}>
            <Icon name="retour" size={14} /> Produits &amp; stock
          </Link>
          <h1>Catégories</h1>
          <p className="sous">Les familles de produits de la boutique (cartables, tabliers…).</p>
        </div>
      </div>
      <div className="pile">
        <NewCategory />
        <CategoryList cats={cats} />
      </div>
    </>
  );
}
