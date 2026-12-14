"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Défilement inertiel (Lenis) synchronisé avec ScrollTrigger.
 * Désactivé si l'utilisateur a demandé la réduction des animations ou s'il
 * navigue au doigt (pointer: coarse) : le scroll natif y reste plus fiable.
 * À poser une fois dans le layout racine : <SmoothScroll />
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<{ scrollTo: (t: number, o?: { immediate?: boolean }) => void } | null>(
    null,
  );

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduced || coarse) return;

    let cancelled = false;
    let cleanup = () => {};

    Promise.all([import("lenis"), import("@/lib/gsap")]).then(
      ([{ default: Lenis }, { gsap, ScrollTrigger }]) => {
        if (cancelled) return;
        const lenis = new Lenis({
          duration: 1.05,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.6,
        });
        lenisRef.current = lenis;

        // Lenis pilote le scroll, GSAP pilote l'horloge : un seul rAF pour les deux.
        lenis.on("scroll", () => ScrollTrigger.update());
        const tick = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        // Apres un blocage du fil principal (montage d'une page), GSAP ne
        // rattrape que 33 ms : les timelines ralentissent au lieu de sauter.
        gsap.ticker.lagSmoothing(500, 33);

        cleanup = () => {
          gsap.ticker.remove(tick);
          lenis.destroy();
          lenisRef.current = null;
        };
      },
    );

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  // À chaque changement de page, remonter en haut IMMÉDIATEMENT : Next remet
  // window à zéro, mais Lenis garde sa cible interne et ré-imposait l'ancienne
  // position — on arrivait sur chaque page déjà défilée en bas.
  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
