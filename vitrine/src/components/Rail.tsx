"use client";

/*
 * Cette règle interdit d'appeler `setState` dans le corps d'un effet. Les
 * effets ci-dessous synchronisent l'état React avec des systèmes extérieurs —
 * la position de défilement, la taille de la fenêtre, le changement de page —
 * ce que la documentation React autorise explicitement. La lecture initiale
 * doit se faire après le montage, sinon le rendu serveur et le rendu client
 * divergeraient (`window` n'existe pas côté serveur).
 */
 

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const ChevronIcon = ({ className = "h-5 w-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
    <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Le rail : un titre à gauche, un lien « tout voir » à droite, et une rangée
 * de cartes qui défile horizontalement, avec des flèches et des points de
 * progression. C'est la mise en page demandée par le client pour les
 * catégories comme pour les meilleures ventes.
 *
 * Le défilement natif fait le travail (scroll-snap) : les flèches ne font que
 * pousser le conteneur d'une page. Sur téléphone on fait glisser au doigt,
 * les flèches disparaissent.
 */
export function Rail({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);

  const measure = useCallback(() => {
    const node = track.current;
    // Largeur nulle (rail pas encore posé, redimensionnement) : le quotient
    // vaudrait Infinity et `Array.from({ length })` planterait le rendu.
    if (!node || node.clientWidth === 0) return;
    const total = Math.max(1, Math.round(node.scrollWidth / node.clientWidth));
    setPages(total);
    setPage(Math.round(node.scrollLeft / node.clientWidth));
  }, []);

  useEffect(() => {
    measure();
    const node = track.current;
    if (!node) return;
    node.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      node.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  function go(direction: 1 | -1) {
    const node = track.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth, behavior: "smooth" });
  }

  const atStart = page <= 0;
  const atEnd = page >= pages - 1;

  return (
    <section className="shell-wide">
      {title ? (
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="t-title">{title}</h2>
          <Link
            href={href}
            className="t-meta font-semibold uppercase tracking-[0.12em] underline underline-offset-4 hover:text-vertex-600"
          >
            {linkLabel}
          </Link>
        </div>
      ) : null}

      <div className={`relative ${title ? "mt-10" : ""}`}>
        <ul
          ref={track}
          className="grid auto-cols-[minmax(60%,1fr)] grid-flow-col gap-5 overflow-x-auto scroll-smooth pb-2 sm:auto-cols-[minmax(38%,1fr)] lg:auto-cols-[minmax(22%,1fr)] xl:auto-cols-[minmax(18.4%,1fr)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {children}
        </ul>

        {/* Les flèches ne servent qu'au pointeur : au doigt on fait glisser. */}
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={atStart}
          aria-label="Précédent"
          className="absolute -start-4 top-[38%] hidden h-11 w-11 place-items-center rounded-full bg-ink-900 text-white shadow-lg transition-opacity disabled:pointer-events-none disabled:opacity-0 lg:grid"
        >
          <ChevronIcon className="h-5 w-5 rotate-90" />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={atEnd}
          aria-label="Suivant"
          className="absolute -end-4 top-[38%] hidden h-11 w-11 place-items-center rounded-full bg-ink-900 text-white shadow-lg transition-opacity disabled:pointer-events-none disabled:opacity-0 lg:grid"
        >
          <ChevronIcon className="h-5 w-5 -rotate-90" />
        </button>
      </div>

      {pages > 1 ? (
        <div className="mt-6 flex justify-center gap-2" aria-hidden="true">
          {Array.from({ length: pages }, (_, index) => (
            <span
              key={index}
              className={`h-2 w-2 rounded-full transition-colors ${
                index === page ? "bg-ink-900" : "bg-ink-300"
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
