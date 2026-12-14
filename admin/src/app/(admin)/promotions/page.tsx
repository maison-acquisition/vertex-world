import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { NewPromo, PromoList, type Promo } from "./PromoViews";

export const metadata = { title: "Promotions" };

export default async function Page() {
  await requireUser("promotions");
  const promos = await q<Promo>(
    `SELECT p.id, p.code, p.kind, p.amount, p.starts_at, p.ends_at, p.active, p.uses,
            coalesce((SELECT sum(o.discount_dzd) FROM orders o WHERE o.promo_code = p.code AND o.status <> 'annulee'), 0)::int AS total_discount
     FROM promos p ORDER BY p.active DESC, p.created_at DESC`,
  );
  return (
    <>
      <div className="entete">
        <div>
          <div className="mini discret-txt" style={{ marginBottom: 6 }}>Boutique</div>
          <h1>Promotions</h1>
          <p className="sous">Codes de réduction pour le site de vente.</p>
        </div>
      </div>
      <div className="pile">
        <NewPromo />
        <PromoList promos={promos} />
      </div>
    </>
  );
}
