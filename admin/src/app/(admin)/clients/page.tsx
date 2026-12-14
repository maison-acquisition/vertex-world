import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { dzd } from "@/lib/catalog";
import { q } from "@/lib/db";

export const metadata = { title: "Clients" };

export default async function Page() {
  await requireUser("clients");
  const rows = await q<{ id: number; name: string; email: string; phone: string | null; verified: boolean; created_at: string; n: number; total: number; last: string | null }>(
    `SELECT c.id, c.name, c.email, c.phone, c.verified, c.created_at,
            count(o.id) FILTER (WHERE o.status <> 'annulee')::int AS n,
            coalesce(sum(o.total_dzd) FILTER (WHERE o.status = 'livree'), 0)::int AS total,
            max(o.created_at) AS last
     FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
     GROUP BY c.id ORDER BY coalesce(max(o.created_at), c.created_at) DESC`,
  );
  return (
    <>
      <div className="entete">
        <div>
          <h1>Clients</h1>
          <p className="sous">Les comptes créés sur le site de vente. Les plus récents d&apos;abord.</p>
        </div>
      </div>
      <div className="bloc">
        {rows.length === 0 ? (
          <div className="vide-bloc"><p>Aucun client pour l&apos;instant. Ils apparaissent dès leur inscription sur le site.</p></div>
        ) : (
          <div className="liste">
            {rows.map((c) => (
              <Link key={c.id} href={`/clients/${c.id}`} className="item ouvrable">
                <div className="qui">
                  <strong>{c.name || c.email}</strong>
                  <div className="detail">{c.email}{c.phone ? ` · ${c.phone}` : ""}</div>
                </div>
                <div className="fin">
                  <span className="mini discret-txt">{c.n} commande{c.n > 1 ? "s" : ""} · {dzd(c.total)}</span>
                  {c.verified ? <span className="pastille ok"><span className="point" />Vérifié</span> : <span className="pastille attente"><span className="point" />E-mail non vérifié</span>}
                  <span className="bouton petit">Voir la fiche</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
