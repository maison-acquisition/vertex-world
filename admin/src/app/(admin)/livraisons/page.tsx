import { requireUser } from "@/lib/auth";
import { dzd } from "@/lib/catalog";
import { listOrders } from "@/lib/order-queries";
import { shippingConfig } from "@/lib/shipping";
import { WILAYAS } from "@/lib/wilayas";
import { OrderActions } from "../commandes/OrderViews";
import { ShippingForm } from "../parametres/SettingsViews";

export const metadata = { title: "Livraisons" };

/** La tournée : le livreur ne voit que ses colis ; le gérant voit tous ceux en route. */
export default async function Page() {
  const user = await requireUser("livraisons");
  const orders =
    user.role === "livreur"
      ? await listOrders("o.status = 'expediee' AND o.courier_id = $1", [user.id])
      : await listOrders("o.status = 'expediee'");
  const total = orders.reduce((s, o) => s + o.total_dzd, 0);
  // Les frais de livraison se règlent ici (le gérant seulement), plus dans les paramètres.
  const cfg = user.role === "gerant" ? await shippingConfig() : null;
  return (
    <>
      <div className="entete">
        <div>
          <h1>{user.role === "livreur" ? "Ma tournée" : "Livraisons en cours"}</h1>
          <p className="sous">{orders.length} colis · {dzd(total)} à encaisser</p>
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="bloc vide-bloc"><p>Aucun colis en route pour l&apos;instant.</p></div>
      ) : (
        <div className="pile">
          {orders.map((o) => (
            <section key={o.id} className="bloc">
              <div className="entre" style={{ alignItems: "flex-start", marginBottom: 10 }}>
                <div>
                  <h2>{o.name}</h2>
                  <div className="mini discret-txt">{o.number}{user.role !== "livreur" && o.courier ? ` · ${o.courier}` : ""}</div>
                </div>
                <strong className="mono">{dzd(o.total_dzd)}</strong>
              </div>
              <p style={{ margin: "0 0 4px" }}><strong>{o.wilaya}</strong> — {o.commune} · {o.delivery === "stopdesk" ? "Point de retrait" : "Domicile"}</p>
              {o.address && <p className="discret-txt" style={{ margin: "0 0 8px" }}>{o.address}</p>}
              <p className="mini discret-txt" style={{ margin: "0 0 12px" }}>{o.items.map((i) => `${i.qty} × ${i.label}`).join(" · ")}</p>
              <div className="ligne">
                <a className="bouton" href={`tel:${o.phone.replace(/\s/g, "")}`}>Appeler {o.phone}</a>
                <OrderActions order={o} couriers={[]} role={user.role === "livreur" ? "livreur" : "gerant"} />
              </div>
            </section>
          ))}
        </div>
      )}
      {cfg && (
        <div style={{ marginTop: 28 }}>
          <ShippingForm initial={cfg} wilayas={[...WILAYAS]} />
        </div>
      )}
    </>
  );
}
