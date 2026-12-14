import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { dzd } from "@/lib/catalog";
import { couriers, getOrder } from "@/lib/order-queries";
import { Icon } from "@/components/Icon";
import { OrderActions } from "../OrderViews";
import { STATUS } from "@/lib/order-status";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("commandes");
  const id = Number((await params).id);
  const o = Number.isInteger(id) ? await getOrder(id) : null;
  if (!o) notFound();
  const list = await couriers();
  return (
    <>
      <div className="entete">
        <div>
          <Link href="/commandes" className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}>
            <Icon name="retour" size={14} /> Commandes
          </Link>
          <h1>Commande {o.number}</h1>
          <p className="sous">
            Passée le {new Date(o.created_at).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}
            {o.courier ? ` · livreur : ${o.courier}` : ""}
          </p>
        </div>
        <span className={`pastille ${STATUS[o.status].cls}`}><span className="point" />{STATUS[o.status].txt}</span>
      </div>
      <div className="pile">
        <section className="bloc">
          <OrderActions order={o} couriers={list} role={user.role} />
        </section>
        <div className="grille deux">
          <section className="bloc">
            <div className="bloc-titre"><h2>Client</h2></div>
            <p style={{ margin: 0 }}><strong>{o.name}</strong></p>
            <p style={{ margin: "6px 0" }}><a className="bouton petit" href={`tel:${o.phone.replace(/\s/g, "")}`}>Appeler {o.phone}</a></p>
            {o.email && <p className="mini discret-txt" style={{ margin: 0 }}>{o.email}</p>}
            {o.customer_id && <p style={{ margin: "10px 0 0" }}><Link className="mini" href={`/clients/${o.customer_id}`}>Voir la fiche du client →</Link></p>}
          </section>
          <section className="bloc">
            <div className="bloc-titre"><h2>Livraison</h2></div>
            <p style={{ margin: 0 }}><strong>{o.wilaya}</strong> — {o.commune}</p>
            <p style={{ margin: "6px 0" }}>{o.delivery === "stopdesk" ? "Point de retrait (stop desk)" : "À domicile"}</p>
            {o.address && <p className="discret-txt" style={{ margin: 0 }}>{o.address}</p>}
            {o.note && <div className="avis" style={{ marginTop: 12 }}>{o.note}</div>}
          </section>
        </div>
        <section className="bloc">
          <div className="bloc-titre"><h2>Articles</h2></div>
          <table>
            <thead><tr><th>Article</th><th>Réf.</th><th className="nb">Qté</th><th className="nb">Prix</th></tr></thead>
            <tbody>
              {o.items.map((i, k) => (
                <tr key={k}><td>{i.label}</td><td className="mini discret-txt">{i.sku}</td><td className="nb">{i.qty}</td><td className="nb mono">{dzd(i.unit_dzd * i.qty)}</td></tr>
              ))}
              {o.discount_dzd > 0 && <tr><td colSpan={3}>Remise {o.promo_code}</td><td className="nb mono">−{dzd(o.discount_dzd)}</td></tr>}
              {o.shipping_dzd > 0 && <tr><td colSpan={3}>Livraison</td><td className="nb mono">{dzd(o.shipping_dzd)}</td></tr>}
              <tr><td colSpan={3}><strong>À encaisser à la livraison</strong></td><td className="nb mono"><strong>{dzd(o.total_dzd)}</strong></td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
