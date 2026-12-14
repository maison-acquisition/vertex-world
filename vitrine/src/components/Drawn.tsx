"use client";

import { useRef } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Les outils d'écolier qui dessinent la page Univers — GSAP DrawSVG pour
 * tous les tracés, déclenchés par ScrollTrigger à l'entrée de la section,
 * une seule fois par visite :
 *
 * — le crayon trace le carré côté par côté (0,5 s le côté), la règle
 *   l'accompagne et pivote de 90° à chaque coin pendant une courte pause ;
 * — le compas — deux branches sur charnière, pointe plantée au centre —
 *   tourne à 360° pendant que le cercle se dessine sous sa mine ;
 * — le feutre, incliné comme tenu en main, glisse en laissant sa trace.
 *
 * Chaque outil marque une pause de 0,5 s à la fin, puis s'efface. Le
 * contenu est lisible sans les animations.
 */

/** Le crayon, en volume : pans ombrés, virole or, bois, mine. Pointe en bas. */
function PencilObject({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 64" className={className} aria-hidden="true">
      <rect x="3" y="2" width="4" height="44" fill="#A80A0E" rx="1" />
      <rect x="7" y="2" width="4" height="44" fill="#C40D11" />
      <rect x="11" y="2" width="4" height="44" fill="#E1141A" rx="1" />
      <rect x="3" y="42" width="12" height="4" fill="#F7C331" />
      <path d="M3 46h12L9 60z" fill="#E3BE8C" />
      <path d="M3 46h6L9 60z" fill="#D2A972" />
      <path d="M7.4 55.5h3.2L9 60z" fill="#2E2A25" />
      <rect x="3" y="0" width="12" height="3" rx="1.5" fill="#E8709B" />
    </svg>
  );
}

/** La règle graduée : plastique translucide, graduation longue tous les 5 traits. */
function RulerObject({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 18" className={className} aria-hidden="true">
      <rect width="140" height="18" rx="2.5" fill="#FAD264" fillOpacity="0.68" />
      <rect width="140" height="5" rx="2.5" fill="#FCE3A0" fillOpacity="0.55" />
      <rect y="15" width="140" height="3" rx="1.5" fill="#E8A317" fillOpacity="0.6" />
      <g stroke="#5B5148" strokeWidth="1">
        {Array.from({ length: 27 }, (_, i) => (
          <line key={i} x1={5 + i * 5} y1="0" x2={5 + i * 5} y2={i % 5 === 0 ? 9 : 5.5} />
        ))}
      </g>
    </svg>
  );
}

/* Un côté de 0,5 s, une pause de 0,17 s à chaque coin pour pivoter :
   2,51 s de tracé par carré. */
const SIDE_S = 0.5;
const CORNER_S = 0.17;
const sideStart = (i: number) => i * (SIDE_S + CORNER_S);
const DRAW_END = sideStart(3) + SIDE_S;

/* La règle, posée le long du côté en cours : position et angle par côté. */
const RULER_POSES = [
  { left: "50%", top: "0%" },
  { left: "100%", top: "50%" },
  { left: "50%", top: "100%" },
  { left: "0%", top: "50%" },
];

/** Le tracé complet d'UNE carte : crayon côté par côté, règle qui pivote. */
function frameTimeline(frame: HTMLElement) {
  const trace = frame.querySelector(".drawn-frame__trace");
  const pencil = frame.querySelector(".drawn-frame__pencil");
  const ruler = frame.querySelector(".drawn-frame__ruler");
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  if (!trace || !pencil || !ruler) return tl;

  tl.set(trace, { drawSVG: "0% 0%", visibility: "visible" }, 0);

  // La règle arrive sur le bord haut, puis pivote de 90° à chaque coin.
  tl.set(
    ruler,
    { display: "block", opacity: 0, xPercent: -50, yPercent: -50, rotation: 0, ...RULER_POSES[0] },
    0,
  );
  tl.to(ruler, { opacity: 1, duration: 0.15 }, 0);

  // Le crayon part du coin haut-gauche, la pointe posée sur le trait.
  tl.set(pencil, { display: "block", opacity: 1, left: "1.5%", top: "1.5%", rotation: -32 }, 0);

  // Sens horaire : haut, droite, bas, gauche. Le trait n'avance que
  // pendant les côtés ; aux coins, tout marque la pause du pivot.
  const pencilMoves = [
    { left: "98.5%" },
    { top: "98.5%" },
    { left: "1.5%" },
    { top: "1.5%" },
  ];
  const pencilAngles = [58, 148, 238];

  for (let i = 0; i < 4; i += 1) {
    const at = sideStart(i);
    tl.to(trace, { drawSVG: `0% ${(i + 1) * 25}%`, duration: SIDE_S }, at);
    tl.to(pencil, { ...pencilMoves[i], duration: SIDE_S }, at);
    if (i < 3) {
      // La pause au coin : la règle se repositionne, le crayon s'incline.
      tl.to(
        ruler,
        { ...RULER_POSES[i + 1], rotation: 90 * (i + 1), duration: CORNER_S, ease: "power1.inOut" },
        at + SIDE_S,
      );
      tl.to(pencil, { rotation: pencilAngles[i], duration: CORNER_S, ease: "power1.inOut" }, at + SIDE_S);
    }
  }

  // Les outils restent posés un demi-temps, puis s'effacent.
  tl.to([pencil, ruler], { opacity: 0, duration: 0.3, ease: "power1.out" }, DRAW_END + 0.5);
  // Leurs boîtes finissent AU CENTRE : posées au bord, elles créaient un
  // défilement horizontal invisible en écriture droite-gauche.
  tl.set(pencil, { left: "50%", top: "50%" });
  tl.set(ruler, { left: "50%", top: "50%", rotation: 0 });
  return tl;
}

/**
 * L'orchestrateur : UNE timeline maîtresse, déclenchée une seule fois au
 * premier passage de la section dans l'écran, qui enchaîne les cartes une
 * par une — jamais deux tracés en même temps. Quand le tracé d'une carte se
 * termine, celui de la suivante démarre (la pause et l'effacement des
 * outils débordent sur le début de la carte suivante).
 */
export function DrawnSequence({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const frames = gsap.utils.toArray<HTMLElement>(".drawn-frame", root.current);
      if (frames.length === 0) return;

      const master = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top 80%", once: true },
      });
      frames.forEach((frame, i) => {
        // Chaque carte démarre à la fin du TRACÉ de la précédente.
        master.add(frameTimeline(frame), i === 0 ? 0 : "-=0.8");
      });
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}

/** Le cadre d'une carte : le dessin lui-même est piloté par DrawnSequence. */
export function DrawnFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="drawn-frame relative">
      {children}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path
          d="M1.5 1.5 H 98.5 V 98.5 H 1.5 Z"
          fill="none"
          stroke="var(--color-vertex-500)"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
          className="drawn-frame__trace"
        />
      </svg>

      <div className="drawn-frame__ruler pointer-events-none absolute hidden w-[70%]">
        <RulerObject className="h-[18px] w-full" />
      </div>

      <div className="drawn-frame__pencil pointer-events-none absolute hidden w-4 -translate-x-1/2 -translate-y-full">
        <PencilObject className="h-14 w-4 drop-shadow-[2px_3px_2px_rgba(22,19,15,0.25)]" />
      </div>
    </div>
  );
}

/**
 * Le cercle au compas. Deux branches rigides sur charnière à molette : la
 * pointe métallique reste plantée au centre (c'est le pivot), la branche
 * porte-mine tient le crayon posé sur le rayon. L'ensemble tourne à 360°
 * pendant que le cercle se dessine sous la mine, en synchronisation exacte.
 */
export function CompassCircle({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const trace = ".compass__trace";
      const tool = ".compass__tool";

      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top 82%", once: true },
        defaults: { ease: "none" },
      });
      tl.set(trace, { drawSVG: "0% 0%", visibility: "visible" }, 0);
      // Le pivot est la pointe, exactement au centre du cercle.
      tl.set(tool, { opacity: 1, transformOrigin: "28px 28px" }, 0);
      tl.to(trace, { drawSVG: "100%", duration: 1.75 }, 0);
      tl.to(tool, { rotation: 360, duration: 1.75 }, 0);
      tl.to(tool, { opacity: 0, duration: 0.3, ease: "power1.out" }, 1.75 + 0.5);
    },
    { scope: root },
  );

  return (
    <span ref={root} className="compass relative inline-grid h-14 w-14 shrink-0 place-items-center">
      <svg aria-hidden="true" viewBox="0 0 56 56" className="absolute inset-0 h-full w-full overflow-visible">
        {/* Le tracé part d'en haut : le cercle est tourné de -90°. */}
        <circle
          cx="28"
          cy="28"
          r="24"
          fill="none"
          stroke="var(--color-vertex-500)"
          strokeWidth="2.4"
          transform="rotate(-90 28 28)"
          className="compass__trace"
        />
        {/* Le compas : pointe en (28,28), mine en (28,4), charnière en (14,16). */}
        <g className="compass__tool" opacity="0">
          {/* La branche pointe, et sa pointe métallique. */}
          <line x1="14" y1="16" x2="26" y2="26" stroke="#8C8177" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M25 24.4 28 28l-4.4-1.4z" fill="#4A413A" />
          {/* La branche porte-mine. */}
          <line x1="14" y1="16" x2="24.4" y2="7.4" stroke="#857A6F" strokeWidth="2.8" strokeLinecap="round" />
          {/* La bague du porte-mine, puis le crayon en bois et sa mine. */}
          <circle cx="24.8" cy="7" r="1.9" fill="#3A322A" />
          <line x1="25.6" y1="6.3" x2="27.6" y2="4.4" stroke="#E3BE8C" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="28" cy="4" r="1" fill="#2E2A25" />
          {/* La charnière : petit manche, plaque, molette de réglage crantée. */}
          <line x1="14" y1="16" x2="11" y2="12.6" stroke="#3A322A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="16" r="2.6" fill="#3A322A" />
          <circle cx="14" cy="16" r="1.1" fill="#F7C331" />
          <circle cx="19" cy="15.5" r="2" fill="#C9C2B8" stroke="#857A6F" strokeWidth="1.2" strokeDasharray="0.9 0.9" />
        </g>
      </svg>
      <span className="t-strong t-mono relative">{children}</span>
    </span>
  );
}

/** Le feutre, en volume : corps galbé, capuchon, pointe biseautée. */
function MarkerObject({ color, className = "" }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 22" className={className} aria-hidden="true">
      {/* Le corps, éclairé par le haut, ombré dessous. */}
      <rect x="12" y="5" width="26" height="12" rx="4" fill={color} />
      <rect x="12" y="5" width="26" height="4.5" rx="2.2" fill="#ffffff" opacity="0.3" />
      <rect x="12" y="13.5" width="26" height="3.5" rx="1.7" fill="#16130F" opacity="0.18" />
      {/* Le capuchon arrière, avec son clip. */}
      <rect x="36" y="3.5" width="10" height="15" rx="3.2" fill="#3A322A" />
      <rect x="36" y="3.5" width="10" height="5" rx="2.4" fill="#5B5148" />
      <rect x="44.6" y="6" width="2.2" height="10" rx="1.1" fill="#857A6F" />
      {/* La pointe biseautée. */}
      <path d="M12 6.5 3 10v3l9 3.5z" fill={color} />
      <path d="M3 10l3.4-1.3v5.4L3 13z" fill="#2E2A25" opacity="0.55" />
    </svg>
  );
}

const MARKER_COLORS = { gold: "#E8A317", red: "#C40D11" } as const;

export function Highlight({
  children,
  tone = "gold",
}: {
  children: React.ReactNode;
  tone?: "gold" | "red";
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const tool = ".marker__tool";
      const mark = root.current;
      if (!mark) return;

      gsap.set(mark, { backgroundSize: "0% 100%" });

      const rtl = document.documentElement.dir === "rtl";
      const tl = gsap.timeline({
        scrollTrigger: { trigger: mark, start: "top 85%", once: true },
        defaults: { ease: "power1.inOut" },
      });
      // Incliné comme tenu en main, jamais à plat.
      tl.set(
        tool,
        { display: "block", opacity: 1, left: rtl ? "100%" : "0%", scaleX: rtl ? -1 : 1, rotation: -16 },
        0,
      );
      tl.to(mark, { backgroundSize: "100% 100%", duration: 1.6 }, 0);
      tl.to(tool, { left: rtl ? "0%" : "100%", duration: 1.6 }, 0);
      tl.to(tool, { opacity: 0, duration: 0.3, ease: "power1.out" }, 1.6 + 0.5);
    },
    { scope: root },
  );

  return (
    <mark ref={root} className={`marker marker--${tone}`}>
      {children}
      <span className="marker__tool pointer-events-none absolute hidden" aria-hidden="true">
        <MarkerObject
          color={MARKER_COLORS[tone]}
          className="h-[22px] w-12 drop-shadow-[1px_2px_2px_rgba(22,19,15,0.3)]"
        />
      </span>
    </mark>
  );
}
