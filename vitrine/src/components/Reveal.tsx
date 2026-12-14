"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Révélation au scroll de tous les éléments porteurs de `data-reveal`.
 * Un IntersectionObserver pour tous, rejoué à chaque changement de page.
 * `data-reveal="stagger"` décale les enfants directs les uns après les autres.
 *
 * Tout est créé dans un `gsap.context()` et rendu par `revert()` au nettoyage
 * (pattern officiel gsap-react). CSS requis, voir SKILL.md.
 * À poser une fois dans le layout racine : <RevealProvider />
 */
export function RevealProvider() {
  const pathname = usePathname();

  useEffect(() => {
    const targets = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (targets.length === 0) return;

    // Aucune animation ne doit conditionner le contenu : si GSAP ne charge
    // pas ou si l'utilisateur refuse le mouvement, on montre tout.
    const showAll = () => {
      targets.forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
      });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      showAll();
      return;
    }

    let cancelled = false;
    let ctx: { revert: () => void; add: (fn: () => void) => void } | null = null;
    let observer: IntersectionObserver | null = null;

    import("@/lib/gsap")
      .then(({ gsap }) => {
        if (cancelled) return;
        document.documentElement.classList.add("reveal-ready");

        // Un IntersectionObserver plutôt qu'un ScrollTrigger par élément :
        // aucune mesure de mise en page au montage de la page (le
        // ScrollTrigger.refresh() d'avant tombait pile pendant la
        // transition et la faisait hoqueter sur les appareils modestes).
        // La marge basse reproduit l'ancien déclenchement « top 88% ».
        const gctx = gsap.context(() => {});
        ctx = gctx;
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              observer?.unobserve(entry.target);
              const el = entry.target as HTMLElement;
              const stagger = el.dataset.reveal === "stagger";
              gctx.add(() => {
                gsap.to(stagger ? Array.from(el.children) : el, {
                  opacity: 1,
                  y: 0,
                  duration: 0.85,
                  ease: "power3.out",
                  stagger: stagger ? 0.08 : 0,
                });
              });
            }
          },
          { rootMargin: "0px 0px -12% 0px" },
        );

        gctx.add(() => {
          targets.forEach((el) => {
            if (el.dataset.reveal === "stagger") {
              gsap.set(el, { opacity: 1, y: 0 });
              gsap.set(Array.from(el.children), { opacity: 0, y: 26 });
            }
            observer?.observe(el);
          });
        });
      })
      .catch(showAll);

    return () => {
      cancelled = true;
      observer?.disconnect();
      ctx?.revert();
    };
  }, [pathname]);

  return null;
}
