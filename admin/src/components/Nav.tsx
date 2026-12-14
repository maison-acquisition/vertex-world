"use client";
// Menu en quatre grandes sections (Accueil, Boutique, Gestion du site internet,
// Paramètres) : un rectangle par section, flèche à droite, qui s'ouvre sur ses
// sous-sections. Il vit dans le layout : il n'est jamais reconstruit au
// changement de page, seuls aria-current et la section ouverte bougent.
// Sur téléphone : les quatre sections en barre du bas, chacune ouvre un panneau.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type Item = { id: string; href: string; label: string; court: string; partie: string };
type Section = { id: string; label: string; court: string; href: string };

const ICONE: Record<string, string> = { accueil: "accueil", boutique: "vente", site: "contenu", parametres: "parametres" };

export function Nav({ sections, items, counts }: { sections: Section[]; items: Item[]; counts: Record<string, number> }) {
  const path = usePathname();
  const matches = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  // La page la plus précise l'emporte (/produits/categories n'allume pas aussi /produits).
  const best = items.filter((m) => matches(m.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const active = (href: string) => href === best;
  const groups = sections
    .map((s) => ({ ...s, items: items.filter((m) => m.partie === s.id) }))
    .filter((g) => g.items.length > 0);
  const current = groups.find((g) => g.items.some((m) => active(m.href)) || (g.id === "parametres" && path === "/parametres"))?.id ?? null;
  const [open, setOpen] = useState<Record<string, boolean>>(() => (current ? { [current]: true } : {}));
  const [sheet, setSheet] = useState<string | null>(null);
  // Changement de page : la section de la page s'ouvre, le panneau téléphone se ferme.
  useEffect(() => {
    if (current) setOpen((o) => (o[current] ? o : { ...o, [current]: true }));
    setSheet(null);
  }, [path, current]);

  const total = (g: (typeof groups)[number]) => g.items.reduce((s, m) => s + (counts[m.id] ?? 0), 0);
  // Une section d'une seule page (Accueil, ou la tournée du livreur) est un lien direct.
  const direct = (g: (typeof groups)[number]) => (g.items.length === 1 ? g.items[0] : null);

  return (
    <nav className="nav" aria-label="Menu">
      {groups.map((g) => {
        const seul = direct(g);
        const n = total(g);
        const estOuverte = !!open[g.id];
        const ici = current === g.id;
        if (seul)
          return (
            <Link key={g.id} href={seul.href} className={`section${ici ? " ici" : ""}`} aria-current={active(seul.href) ? "page" : undefined}>
              <Icon name={ICONE[g.id] ?? g.id} />
              <span className="long">{g.id === "accueil" ? g.label : seul.label}</span>
              <span className="court">{g.id === "accueil" ? g.court : seul.court}</span>
              {n ? <span className="compteur">{n}</span> : null}
              <span className="fleche" aria-hidden="true">›</span>
            </Link>
          );
        return (
          <div key={g.id} className={`groupe${estOuverte ? " ouvert" : ""}`}>
            <button
              type="button"
              className={`section${ici ? " ici" : ""}`}
              aria-expanded={estOuverte}
              onClick={() => {
                // Ordinateur : on déplie. Téléphone : on ouvre le panneau au-dessus de la barre.
                if (window.matchMedia("(max-width: 860px)").matches) setSheet((s) => (s === g.id ? null : g.id));
                else setOpen((o) => ({ ...o, [g.id]: !o[g.id] }));
              }}
            >
              <Icon name={ICONE[g.id] ?? g.id} />
              <span className="long">{g.label}</span>
              <span className="court">{g.court}</span>
              {n && !estOuverte ? <span className="compteur">{n}</span> : null}
              <span className="fleche" aria-hidden="true">›</span>
            </button>
            <div className={`sous${sheet === g.id ? " panneau" : ""}`}>
              {sheet === g.id && <div className="panneau-titre">{g.label}</div>}
              {g.items.map((m) => (
                <Link key={m.id} href={m.href} aria-current={active(m.href) ? "page" : undefined} className="nav-lien" onClick={() => setSheet(null)}>
                  <Icon name={m.id} size={17} />
                  <span>{m.label}</span>
                  {counts[m.id] ? <span className="compteur">{counts[m.id]}</span> : null}
                </Link>
              ))}
            </div>
          </div>
        );
      })}
      {sheet && <button type="button" className="voile" aria-label="Fermer" onClick={() => setSheet(null)} />}
    </nav>
  );
}
