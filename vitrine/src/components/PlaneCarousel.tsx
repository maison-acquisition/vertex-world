"use client";

import { useRef, useState } from "react";

import { gsap, useGSAP } from "@/lib/gsap";
import { BRANCH_FLAGS, WORLD_FLAGS } from "./FlagsWorld";

type Branch = { country: string; role: string; detail: string };

/**
 * L'avion, reconnaissable au premier regard : fuselage blanc éclairé par le
 * haut, rangée de hublots, dérive rouge, ailes, réacteur sous l'aile avec sa
 * flamme d'échappement à l'arrière. Le nez pointe vers la droite.
 */
function Plane({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="pl-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F2EFEA" />
          <stop offset="100%" stopColor="#D6D1C8" />
        </linearGradient>
        <linearGradient id="pl-flame" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F7C331" stopOpacity="0.1" />
          <stop offset="55%" stopColor="#F09819" />
          <stop offset="100%" stopColor="#E1141A" />
        </linearGradient>
      </defs>
      {/* L'aile opposée, derrière le fuselage. */}
      <path d="M78 25 92 11h10L89 25z" fill="#86080B" />
      {/* La dérive et son liseré or, le plan de queue. */}
      <path d="M22 26 34 7h11l-8 19z" fill="#C40D11" />
      <path d="M31.5 12.5h9.5l-2.2 5h-9.4z" fill="#F7C331" />
      <path d="M20 30 8 24h9l7 6z" fill="#A80A0E" />
      {/* Le fuselage, du nez à la queue. */}
      <path
        d="M10 34 C 12 27, 26 24, 46 24 L 118 24 C 136 24, 148 28, 154 33 C 148 40, 132 43, 112 43 L 30 43 C 18 43, 11 39, 10 34 Z"
        fill="url(#pl-body)"
        stroke="#C6C0B6"
        strokeWidth="0.6"
      />
      {/* La ligne de flottaison rouge, les hublots, le pare-brise. */}
      <rect x="26" y="36.5" width="112" height="2.2" rx="1.1" fill="#C40D11" />
      {[52, 63, 74, 85, 96, 107, 118].map((x) => (
        <rect key={x} x={x} y={28.5} width="4.4" height="4.6" rx="1.6" fill="#33475C" />
      ))}
      <path d="M141 27.5 149.5 31l-3 3.4-7.5-3z" fill="#2E3A48" />
      {/* L'aile principale, face éclairée dessus. */}
      <path d="M62 34 36 56h14l32-22z" fill="#C40D11" />
      <path d="M62 34 44 49h6l24-15z" fill="#E1141A" />
      {/* Le réacteur sous l'aile : nacelle, entrée d'air, flamme à l'arrière. */}
      <g className="plane-flame">
        <path d="M60 46.5 44 49.7l16 3.2c-2.6-1.1-2.6-5.3 0-6.4z" fill="url(#pl-flame)" />
      </g>
      <rect x="58" y="45" width="21" height="9.4" rx="4.7" fill="#857A6F" />
      <rect x="58" y="45" width="21" height="3.6" rx="1.8" fill="#B0A79D" />
      <ellipse cx="78.6" cy="49.7" rx="2.3" ry="4.7" fill="#3A322A" />
    </svg>
  );
}

/** Un nuage clay : trois masses rondes, éclairées par le haut, ombre bleutée. */
function Cloud({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 44" className={className} aria-hidden="true">
      <ellipse cx="34" cy="30" rx="30" ry="14" fill="#fff" />
      <ellipse cx="66" cy="22" rx="26" ry="16" fill="#fff" />
      <ellipse cx="92" cy="30" rx="24" ry="12" fill="#fff" />
      <ellipse cx="60" cy="34" rx="52" ry="9" fill="#DCEBF4" />
    </svg>
  );
}

const FLY_S = 2.5;

/**
 * Le tour du monde VERTEX. Le vol suit RÉELLEMENT le chemin courbe (le path
 * SVG pointillé sert de rail à MotionPathPlugin, `autoRotate` incline
 * l'appareil dans les virages), 2,5 s par trajet, l'ombre au sol accompagne
 * et rétrécit avec l'altitude. Le bloc pays change en fondu pendant le vol.
 */
export function PlaneCarousel({
  branches,
  labels,
}: {
  branches: Branch[];
  labels: { prev: string; next: string };
}) {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [flying, setFlying] = useState<null | 1 | -1>(null);
  const [faded, setFaded] = useState(false);

  const count = branches.length;
  const branch = branches[index];
  const Flag = WORLD_FLAGS[BRANCH_FLAGS[index] ?? "dz"];

  const { contextSafe } = useGSAP(
    () => {
      // Au repos : posé au départ du chemin, léger flottement (pas de vol).
      gsap.set(".plane-craft", {
        motionPath: { path: ".plane-path", align: ".plane-path", alignOrigin: [0.5, 0.62], start: 0.04, end: 0.04 },
      });
      gsap.set(".plane-shadow", { xPercent: -1180, opacity: 0.85 });
      gsap.to(".plane-bob", { y: 4, rotation: 1, duration: 1.9, yoyo: true, repeat: -1, ease: "sine.inOut" });
      // La flamme du réacteur vacille en permanence, ancrée à la nacelle.
      gsap.to(".plane-flame", {
        scaleX: 1.3,
        opacity: 0.7,
        duration: 0.14,
        yoyo: true,
        repeat: -1,
        ease: "none",
        transformOrigin: "100% 50%",
      });
    },
    { scope: root },
  );

  const fly = contextSafe((direction: 1 | -1, to?: number) => {
    if (flying) return;
    const target = to ?? (index + direction + count) % count;
    setFlying(direction);

    // Au doigt (défilement natif, Lenis absent) : si le ciel n'est pas
    // visible au moment du tap, on le replace sous l'en-tête pour VOIR le
    // vol — sinon l'avion passe hors écran (retour client mobile, 07/09/2026).
    // (Requête DOM plutôt que root.current : la règle react-hooks/refs
    // prend la fermeture contextSafe pour du rendu.)
    const sky = document.querySelector<HTMLElement>(".sky-wrap .sky");
    if (sky && window.matchMedia("(pointer: coarse)").matches) {
      const r = sky.getBoundingClientRect();
      const headerH = 88;
      if (r.top < headerH - 8 || r.bottom > window.innerHeight) {
        window.scrollTo({ top: window.scrollY + r.top - headerH, behavior: "smooth" });
      }
    }

    // Le sens physique du vol : la page arabe est en miroir.
    const rtl = document.documentElement.dir === "rtl";
    const forward = rtl ? direction === -1 : direction === 1;

    const tl = gsap.timeline({
      onComplete: () => {
        // Retour discret au point de départ pour le prochain vol.
        gsap.to(".plane-craft", { opacity: 0, duration: 0.25, onComplete: () => {
          gsap.set(".plane-craft", {
            motionPath: { path: ".plane-path", align: ".plane-path", alignOrigin: [0.5, 0.62], start: 0.04, end: 0.04 },
            rotation: 0,
          });
          gsap.set(".plane-shadow", { xPercent: -1180 });
          gsap.to(".plane-craft", { opacity: 1, duration: 0.3 });
        }});
        setFlying(null);
      },
    });

    // Le vol, le long du vrai chemin courbe.
    tl.to(".plane-craft", {
      motionPath: {
        path: ".plane-path",
        align: ".plane-path",
        alignOrigin: [0.5, 0.62],
        start: forward ? 0.04 : 0.96,
        end: forward ? 0.96 : 0.04,
        autoRotate: true,
      },
      duration: FLY_S,
      ease: "power1.inOut",
    }, 0);

    // L'ombre au sol : elle suit, s'éloigne au décollage, revient à l'atterrissage.
    tl.fromTo(
      ".plane-shadow",
      { xPercent: forward ? -1180 : 1080 },
      { xPercent: forward ? 1080 : -1180, duration: FLY_S, ease: "power1.inOut" },
      0,
    );
    tl.to(".plane-shadow", { scale: 0.5, opacity: 0.3, duration: FLY_S / 2, ease: "sine.in" }, 0);
    tl.to(".plane-shadow", { scale: 1, opacity: 0.85, duration: FLY_S / 2, ease: "sine.out" }, FLY_S / 2);

    // Le pays change en fondu pendant la croisière.
    tl.call(() => setFaded(true), [], FLY_S * 0.32);
    tl.call(() => { setIndex(target); setFaded(false); }, [], FLY_S * 0.68);
  });

  const arrow =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink-300 bg-white text-ink-900 shadow-sm transition-colors hover:border-ink-900 md:h-12 md:w-12";

  return (
    <div ref={root} className="sky-wrap overflow-hidden pb-2">
      {/* ---------- Le ciel ---------- */}
      {/* Mobile compact (07/09/2026) : le bloc entier tient sous ~450 px pour
          que le vol reste visible quand on tape une flèche. */}
      <div className="sky relative h-[16rem] md:h-[23rem]">
        {/* Trois plans de profondeur : lointains flous, proches francs. */}
        <Cloud className="absolute start-[24%] top-[8%] w-16 opacity-40 blur-[1.5px] md:w-20" />
        <Cloud className="absolute end-[30%] top-[38%] w-14 opacity-35 blur-[1.5px] md:w-16" />
        <Cloud className="absolute start-[6%] top-[16%] w-28 opacity-90 md:w-36" />
        <Cloud className="absolute end-[10%] top-[10%] w-40 opacity-75 md:w-52" />
        <Cloud className="absolute start-[38%] top-[52%] w-24 opacity-60 md:w-32" />


        {/* Un seul pays actif dans la scene : celui du bloc de texte
            (il bascule en meme temps que le texte, a mi-vol). */}
        <div className="absolute bottom-6 start-[8%] flex flex-col items-center gap-1.5">
          <Flag className="h-8 w-12 rounded-md shadow-md" />
          <span aria-hidden="true" className="h-6 w-[2px] rounded bg-ink-300" />
        </div>

        {/* Le rail du vol : ce path visible EST la trajectoire MotionPath. */}
        <svg
          aria-hidden="true"
          className="absolute inset-x-[8%] top-[22%] h-[52%] w-[84%]"
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
        >
          {/* Le rail du vol : invisible, il ne sert qu'a MotionPath. */}
          <path className="plane-path" d="M2 36 C 25 4, 75 4, 98 36" fill="none" stroke="none" />
        </svg>

        {/* L'appareil (aligné sur le rail par GSAP) et son ombre. */}
        <div className="plane-craft absolute left-0 top-0">
          <div className="plane-bob">
            <Plane className="h-12 w-32 rtl:-scale-x-100 md:h-16 md:w-44" />
          </div>
        </div>
        <span
          aria-hidden="true"
          className="plane-shadow absolute bottom-4 left-1/2 h-3 w-24 rounded-full bg-ink-900/20 blur-[5px]"
        />
      </div>

      {/* ---------- Le pays ---------- */}
      <div
        className={`shell mt-3 transition-all duration-300 md:mt-10 ${
          faded ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
        }`}
        aria-live="polite"
      >
        <div className="grid grid-cols-[auto_1fr] items-start gap-4 md:gap-8 lg:gap-12">
          <div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-5">
            <Flag className="h-10 w-[60px] rounded-md shadow-md md:h-16 md:w-24 md:rounded-lg" />
            <p className="t-meta t-mono text-ink-500">
              {String(index + 1).padStart(2, "0")}
              <span className="mx-1 text-ink-300">/</span>
              {String(count).padStart(2, "0")}
            </p>
          </div>
          <div>
            <h2 className="t-title">{branch.country}</h2>
            <p className="t-label mt-1 md:mt-2">{branch.role}</p>
            <p className="t-body mt-2 max-w-2xl text-pretty md:mt-4">{branch.detail}</p>
          </div>
        </div>
      </div>

      {/* ---------- Les commandes ---------- */}
      <div className="shell mt-5 flex flex-nowrap items-center justify-center gap-3 md:mt-10 md:flex-wrap md:gap-5">
        <button type="button" onClick={() => fly(-1)} aria-label={labels.prev} className={arrow}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 rtl:rotate-180">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <ol className="flex flex-nowrap items-center justify-center gap-1.5 md:flex-wrap md:gap-2.5">
          {branches.map((b, i) => {
            const MiniFlag = WORLD_FLAGS[BRANCH_FLAGS[i] ?? "dz"];
            return (
              <li key={b.country}>
                <button
                  type="button"
                  onClick={() => fly(i > index ? 1 : -1, i)}
                  aria-label={b.country}
                  aria-current={i === index ? "true" : undefined}
                  className={`block rounded-md transition-all ${
                    i === index ? "ring-2 ring-vertex-500 ring-offset-2" : "opacity-45 hover:opacity-100"
                  }`}
                >
                  <MiniFlag className="h-4 w-6 rounded-[3px] md:h-6 md:w-9 md:rounded-[4px]" />
                </button>
              </li>
            );
          })}
        </ol>

        <button type="button" onClick={() => fly(1)} aria-label={labels.next} className={arrow}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 rtl:rotate-180">
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
