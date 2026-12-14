"use client";

import { useEffect, useRef } from "react";

/**
 * La vidéo de bannière, avec le trio d'attributs exigé par iOS Safari
 * (muted + playsinline + autoplay) ET un repli JavaScript : les mobiles
 * bloquent l'autoplay dans plusieurs cas (mode économie d'énergie,
 * réduction des animations) — au montage puis à chaque entrée dans
 * l'écran, on tente play() explicitement, promesse encaissée. Le poster
 * prend le relais si tout est refusé.
 *
 * Vitesse (20/10/2026) : la vidéo ne se télécharge qu'une fois la page
 * affichée (le poster tient la place), et un écran en hauteur reçoit une
 * version recadrée en portrait trois fois plus légère — en paysage, il
 * n'en voyait de toute façon que le tiers central.
 */
type Sources = { webm: string; mp4: string };

export function BannerVideo({
  poster,
  landscape,
  portrait,
}: {
  poster: string;
  landscape: Sources;
  portrait: Sources;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // La propriété DOM, en plus de l'attribut : certains Safari ne
    // considèrent la vidéo muette que si la propriété l'est avant play().
    video.muted = true;
    video.defaultMuted = true;

    const tryPlay = () => {
      if (video.src && video.paused) video.play().catch(() => {});
    };

    // Le choix de la source et son téléchargement attendent que le
    // navigateur ait fini l'essentiel (page chargée, puis un temps libre).
    let idle = 0;
    const load = () => {
      const set = window.matchMedia("(orientation: portrait)").matches ? portrait : landscape;
      video.src = video.canPlayType('video/webm; codecs="vp9"') ? set.webm : set.mp4;
      tryPlay();
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(load, { timeout: 1500 });
      } else {
        idle = window.setTimeout(load, 300);
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) tryPlay();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(video);

    // Un geste quelconque suffit ensuite à lever le blocage : on retente.
    const onFirstTouch = () => tryPlay();
    window.addEventListener("touchstart", onFirstTouch, { once: true, passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("touchstart", onFirstTouch);
      window.removeEventListener("load", schedule);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
    };
  }, [landscape, portrait]);

  return (
    <video
      ref={ref}
      autoPlay
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}
