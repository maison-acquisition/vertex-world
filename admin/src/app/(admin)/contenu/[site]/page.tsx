import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { pageStats } from "@/lib/content";
import { isSite, SITES } from "@/lib/pages";
import { pubState } from "@/lib/publish";
import { Icon } from "@/components/Icon";
import { PublishBar } from "../PublishBar";

export async function generateMetadata({ params }: { params: Promise<{ site: string }> }) {
  const { site } = await params;
  return { title: isSite(site) ? SITES[site].label : "Contenu" };
}

export default async function Page({ params }: { params: Promise<{ site: string }> }) {
  await requireUser("contenu");
  const { site } = await params;
  if (!isSite(site)) notFound();
  const def = SITES[site];
  const pub = await pubState(site);
  const stats = await pageStats(site);
  return (
    <>
      <div className="entete">
        <div>
          <div className="mini discret-txt" style={{ marginBottom: 6 }}>Gestion du site internet</div>
          <h1>{def.label}</h1>
          <p className="sous">{def.aide}</p>
        </div>
      </div>
      <PublishBar site={site} drafts={pub.drafts} publishAt={pub.publishAt} />
      {site === "boutique" && (
        <div className="avis" style={{ marginBottom: 20 }}>
          <Icon name="produits" />
          <span>
            Les produits ne se modifient pas ici : un produit (nom, description, prix, photos, motifs, stock) se change une seule fois dans{" "}
            <Link href="/produits"><strong>Produits &amp; stock</strong></Link>, et la boutique l&apos;affiche tel quel.
          </span>
        </div>
      )}
      <div className="bloc">
        <div className="liste">
          {Object.keys(def.pages).filter((p) => stats[p]).map((p) => {
            const s = stats[p];
            return (
              <Link key={p} href={`/contenu/${site}/${p}`} className="item ouvrable">
                <div className="qui">
                  <strong>{def.pages[p].label}</strong>
                  <div className="detail">{def.pages[p].aide}</div>
                </div>
                <div className="fin">
                  {s.brouillons > 0 && <span className="pastille attente">{s.brouillons} pas encore en ligne</span>}
                  {s.medias > 0 && <span className="pastille">{s.medias} photo{s.medias > 1 ? "s" : ""}{site === "vitrine" ? " / vidéo" : ""}</span>}
                  {s.aTraduire > 0 ? (
                    <span className="pastille attente"><span className="point" />{s.aTraduire} à traduire</span>
                  ) : (
                    <span className="pastille ok"><span className="point" />Traduit</span>
                  )}
                  <span className="bouton petit">Modifier</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
