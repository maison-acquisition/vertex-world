"use client";

import { useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Chaque nouvelle page apparaît en fondu court (0,4 s) au lieu de
 * s'afficher brutalement : le remplacement de contenu sous le ruban de
 * transition ne claque plus. Un template App Router se remonte à chaque
 * navigation — c'est exactement le déclencheur qu'il faut.
 * `useGSAP` court avant la première peinture : pas de flash de contenu.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!root.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        root.current,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.4, ease: "power1.out", clearProps: "opacity,visibility" },
      );
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
