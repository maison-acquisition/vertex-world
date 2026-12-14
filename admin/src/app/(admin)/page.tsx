import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";

export const metadata = { title: "Accueil" };

export default async function Page() {
  const user = await requireUser("accueil");
  const c = await one<{ nouvelles: number; jour: number; ca: number; messages: number; posts: number }>(
    `SELECT (SELECT count(*) FROM orders WHERE status = 'nouvelle')::int AS nouvelles,
            (SELECT count(*) FROM orders WHERE created_at >= date_trunc('day', now()))::int AS jour,
            (SELECT coalesce(sum(total_dzd), 0) FROM orders WHERE status = 'livree' AND updated_at >= date_trunc('month', now()))::int AS ca,
            (SELECT count(*) FROM messages WHERE NOT read)::int AS messages,
            (SELECT count(*) FROM posts WHERE status = 'publie')::int AS posts`,
  );
  return (
    <>
      <div className="entete">
        <div>
          <h1>Bonjour {user.name.split(" ")[0]}</h1>
          <p className="sous">Ce qu&apos;il y a à faire maintenant, sur les deux sites.</p>
        </div>
      </div>
      <div className="grille trois" style={{ marginBottom: 20 }}>
        {user.role === "gerant" && (
          <>
            <Link href="/commandes" className="chiffre"><div className="etiquette">Commandes à confirmer</div><div className="valeur">{c?.nouvelles ?? 0}</div></Link>
            <div className="chiffre"><div className="etiquette">Commandes aujourd&apos;hui</div><div className="valeur">{c?.jour ?? 0}</div></div>
            <div className="chiffre"><div className="etiquette">Encaissé ce mois</div><div className="valeur">{(c?.ca ?? 0).toLocaleString("fr-FR")} DA</div></div>
          </>
        )}
        <Link href="/messages" className="chiffre"><div className="etiquette">Messages non lus</div><div className="valeur">{c?.messages ?? 0}</div></Link>
        <Link href="/blog" className="chiffre"><div className="etiquette">Publications en ligne</div><div className="valeur">{c?.posts ?? 0}</div></Link>
      </div>
    </>
  );
}
