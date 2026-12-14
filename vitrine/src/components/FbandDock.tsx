"use client";

import { useEffect } from "react";

/**
 * Le bandeau du pied et son amarrage sous l'en-tête collé.
 *
 * 1. Pose `data-amarre` quand il est amarré : seulement alors son dessin
 *    déborde vers le haut pour couvrir le liseré blanc de l'en-tête (voir
 *    FooterChevron, LIP) et sa bande blanche s'efface.
 * 2. Effet aimant (demande du client du 13/12) : si l'on s'arrête en descendant
 *    près de l'emboîtement, la page glisse d'elle-même jusqu'au V complet.
 */
export function FbandDock() {
  useEffect(() => {
    const fband = document.querySelector<HTMLElement>(".fband");
    const band = document.querySelector<HTMLElement>(".band");
    if (!fband || !band) return;

    /** Ce qu'il reste à descendre pour que les deux V s'emboîtent. */
    const gap = () => {
      const b = band.getBoundingClientRect();
      // Amarré : bande blanche (10/52) sous l'en-tête, rouge pile au y = 50.
      return fband.getBoundingClientRect().top - (b.bottom - (b.height * 12) / 52);
    };

    let frame = 0;
    const check = () => {
      frame = 0;
      if (gap() <= 1) fband.setAttribute("data-amarre", "");
      else fband.removeAttribute("data-amarre");
    };

    let lastY = scrollY;
    let down = false;
    let settle = 0;
    const magnet = () => {
      settle = 0;
      const d = gap();
      // Assez près pour « aimanter », assez loin pour laisser lire la dernière section.
      if (down && d > 1 && d < Math.max(160, innerHeight * 0.3)) {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        scrollBy({ top: d, behavior: reduce ? "auto" : "smooth" });
      }
    };

    const onScroll = () => {
      const y = scrollY;
      if (y !== lastY) down = y > lastY;
      lastY = y;
      if (!frame) frame = requestAnimationFrame(check);
      // Fin du défilement (élan compris) : 150 ms sans mouvement.
      clearTimeout(settle);
      settle = window.setTimeout(magnet, 150);
    };

    check();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, []);
  return null;
}
