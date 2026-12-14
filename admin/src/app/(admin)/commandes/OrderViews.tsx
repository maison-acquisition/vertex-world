"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { dzd } from "@/lib/catalog";
import type { OrderRow } from "@/lib/order-queries";
import { moveOrder } from "./actions";
import { STATUS } from "@/lib/order-status";


const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

const FILTRES = [
  { id: "a_traiter", label: "À traiter", test: (s: string) => ["nouvelle", "confirmee", "expediee"].includes(s) },
  { id: "nouvelle", label: "À confirmer", test: (s: string) => s === "nouvelle" },
  { id: "expediee", label: "En livraison", test: (s: string) => s === "expediee" },
  { id: "livree", label: "Livrées", test: (s: string) => s === "livree" },
  { id: "annulee", label: "Annulées", test: (s: string) => s === "annulee" },
  { id: "toutes", label: "Toutes", test: () => true },
];

/** Liste des commandes : s'ouvre sur ce qui reste à traiter (règle de l'ancienne plateforme « maintenant »). */
export function OrderList({ orders }: { orders: OrderRow[] }) {
  const [filtre, setFiltre] = useState("a_traiter");
  const [search, setSearch] = useState("");
  const list = useMemo(() => {
    const f = FILTRES.find((x) => x.id === filtre)!;
    const s = search.trim().toLowerCase();
    return orders.filter(
      (o) => f.test(o.status) && (!s || `${o.number} ${o.name} ${o.phone} ${o.wilaya} ${o.commune}`.toLowerCase().includes(s)),
    );
  }, [orders, filtre, search]);
  const count = (id: string) => orders.filter((o) => FILTRES.find((x) => x.id === id)!.test(o.status)).length;

  return (
    <>
      <div className="barre-liste">
        <div className="segment" role="group" aria-label="Statut">
          {FILTRES.map((f) => (
            <button key={f.id} aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>
              {f.label}{f.id !== "toutes" ? ` (${count(f.id)})` : ""}
            </button>
          ))}
        </div>
        <input type="search" placeholder="N°, nom, téléphone, wilaya…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
      </div>
      <div className="bloc">
        {list.length === 0 ? (
          <div className="vide-bloc">
            <p>{filtre === "a_traiter" ? "Rien à traiter pour l'instant. Les nouvelles commandes du site apparaissent ici." : "Aucune commande."}</p>
          </div>
        ) : (
          <div className="liste">
            {list.map((o) => (
              <Link key={o.id} href={`/commandes/${o.id}`} className="item ouvrable">
                <span className="quand mono">{when(o.created_at)}</span>
                <div className="qui">
                  <strong>{o.name} · {o.number}</strong>
                  <div className="detail">
                    {o.wilaya} — {o.commune} · {o.delivery === "stopdesk" ? "Point de retrait" : "Domicile"} · {o.items.reduce((s, i) => s + i.qty, 0)} article(s)
                  </div>
                </div>
                <div className="fin">
                  <span className="mono">{dzd(o.total_dzd)}</span>
                  <span className={`pastille ${STATUS[o.status].cls}`}><span className="point" />{STATUS[o.status].txt}</span>
                  <span className="bouton petit">Voir</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/** Les gestes possibles sur une commande, selon son statut. */
export function OrderActions({ order, couriers, role }: { order: OrderRow; couriers: { id: number; name: string }[]; role: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [courier, setCourier] = useState<number | "">(order.courier_id ?? couriers[0]?.id ?? "");
  const [askCancel, setAskCancel] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = (status: Parameters<typeof moveOrder>[1], c?: number | null) =>
    start(async () => {
      try {
        setErr(null);
        const r = await moveOrder(order.id, status, c);
        if (r?.error) setErr(r.error);
        else router.refresh();
      } catch (e) {
        setErr((e as Error).message);
      }
    });

  if (role === "livreur")
    return order.status === "expediee" ? (
      <button className="plein" disabled={pending} onClick={() => go("livree")}>Colis remis, {dzd(order.total_dzd)} encaissés</button>
    ) : null;

  return (
    <div className="pile" style={{ gap: 10 }}>
      <div className="ligne">
        {order.status === "nouvelle" && <button className="plein" disabled={pending} onClick={() => go("confirmee")}>Confirmer (client appelé)</button>}
        {(order.status === "nouvelle" || order.status === "confirmee") && (
          <span className="ligne" style={{ gap: 8 }}>
            {couriers.length > 0 ? (
              <select value={courier} onChange={(e) => setCourier(Number(e.target.value))} style={{ width: "auto" }} aria-label="Livreur">
                {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : null}
            <button className={order.status === "confirmee" ? "plein" : ""} disabled={pending} onClick={() => go("expediee", courier || null)}>
              Remettre au livreur
            </button>
          </span>
        )}
        {order.status === "expediee" && <button className="plein" disabled={pending} onClick={() => go("livree")}>Marquer livrée (encaissée)</button>}
        {order.status === "annulee" && <button disabled={pending} onClick={() => go("nouvelle")}>Rétablir la commande</button>}
        {order.status !== "annulee" && order.status !== "livree" && (
          askCancel ? (
            <span className="ligne" style={{ gap: 6 }}>
              <button className="rouge" disabled={pending} onClick={() => go("annulee")}>Annuler la commande</button>
              <button className="discret" onClick={() => setAskCancel(false)}>Non</button>
            </span>
          ) : (
            <button className="discret rouge" onClick={() => setAskCancel(true)}>Annuler…</button>
          )
        )}
      </div>
      {err && <div className="avis urgent">{err}</div>}
    </div>
  );
}
