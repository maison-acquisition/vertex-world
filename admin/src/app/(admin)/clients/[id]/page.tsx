import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { dzd } from "@/lib/catalog";
import { one } from "@/lib/db";
import { listOrders } from "@/lib/order-queries";
import { Icon } from "@/components/Icon";
import { STATUS } from "@/lib/order-status";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("clients");
  const id = Number((await params).id);
  const c = Number.isInteger(id)
    ? await one<{ id: number; name: string; email: string; phone: string | null; verified: boolean; created_at: string }>(
        "SELECT id, name, email, phone, verified, created_at FROM customers WHERE id = $1", [id])
    : null;
  if (!c) notFound();
  const orders = await listOrders("o.customer_id = $1", [id]);
  const livre = orders.filter((o) => o.status === "livree").reduce((s, o) => s + o.total_dzd, 0);
  return (
    <>
      <div className="entete">
        <div>
          <Link href="/clients" className="mini discret-txt ligne" style={{ gap: 4, marginBottom: 8 }}><Icon name="retour" size={14} /> Clients</Link>
          <h1>{c.name || c.email}</h1>
          <p className="sous">Client depuis le {new Date(c.created_at).toLocaleDateString("fr-FR", { dateStyle: "long" })}</p>
        </div>
      </div>
      <div className="grille trois" style={{ marginBottom: 16 }}>
        <div className="chiffre"><div className="etiquette">Commandes</div><div className="valeur">{orders.length}</div></div>
        <div className="chiffre"><div className="etiquette">Encaissé</div><div className="valeur">{dzd(livre)}</div></div>
        <div className="chiffre"><div className="etiquette">E-mail</div><div className="valeur" style={{ fontSize: "var(--t-section)" }}>{c.verified ? "Vérifié" : "Non vérifié"}</div></div>
      </div>
      <section className="bloc" style={{ marginBottom: 16 }}>
        <div className="ligne">
          {c.phone && <a className="bouton" href={`tel:${c.phone.replace(/\s/g, "")}`}>Appeler {c.phone}</a>}
          <a className="bouton" href={`mailto:${c.email}`}>Écrire à {c.email}</a>
        </div>
      </section>
      <section className="bloc">
        <div className="bloc-titre"><h2>Historique</h2></div>
        {orders.length === 0 ? <p className="discret-txt">Aucune commande.</p> : (
          <div className="liste">
            {orders.map((o) => (
              <Link key={o.id} href={`/commandes/${o.id}`} className="item ouvrable">
                <div className="qui"><strong>{o.number}</strong><div className="detail">{new Date(o.created_at).toLocaleDateString("fr-FR")} · {o.wilaya}</div></div>
                <div className="fin"><span className="mono">{dzd(o.total_dzd)}</span><span className={`pastille ${STATUS[o.status].cls}`}><span className="point" />{STATUS[o.status].txt}</span></div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
