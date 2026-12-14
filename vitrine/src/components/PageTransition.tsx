"use client";

/*
 * La transition intercepte les clics de navigation : l'état vit après le
 * montage, synchronisé avec le routeur.
 */

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { gsap, useGSAP } from "@/lib/gsap";

/**
 * La transition de page : le ruban VERTEX traverse l'écran EN UN SEUL
 * SENS, du coin haut-droit au coin bas-gauche (miroir en arabe).
 *
 * Trois règles fixées par le client (03/09/2026) :
 *  1. jamais de retour : le ruban entre par le haut-droit, passe par le
 *     centre, et SORT par le bas-gauche — aucun aller-retour ;
 *  2. au moment clé (changement de page), le logo est pile au centre de
 *     l'écran ;
 *  3. plus le ruban avance vers la gauche, plus il est gros : l'échelle
 *     croît de façon strictement monotone du début à la fin, sans palier.
 *
 * Géométrie : le ruban vole le long de SON PROPRE AXE, incliné de −27°.
 * L'origine des transformations est sa pointe épaisse (là où le logo est
 * posé) : grossir ou tourner ne la déplace jamais.
 *
 * Le point PILOTÉ, lui, est la QUEUE (l'extrémité fine, à l'arrière) :
 * comme le ruban s'allonge vers l'avant depuis la queue, tout point du
 * ruban avance au moins aussi vite qu'elle — si la queue ne recule
 * jamais, RIEN ne recule. La queue suit un profil exponentiel T(u)
 * (vitesse strictement positive, croissante), calé pour que la pointe
 * soit hors écran au départ, PILE AU CENTRE à u = 0,5, et que la queue
 * soit sortie à u = 1. La pointe = queue + longueur(échelle).
 *
 * Le temps p → u ralentit légèrement autour du centre (sans jamais
 * s'arrêter) pour que le logo reste lisible au moment clé, puis accélère
 * franchement vers la sortie.
 *
 * Le logo est un élément HTML séparé, jamais tourné, posé sur la pointe
 * à chaque frame ; il grossit avec le ruban.
 *
 * Synchronisation avec la page (07/09/2026) : arrivé au centre, le ruban
 * lance la navigation et NE REPART QUE lorsque la nouvelle page est montée
 * derrière lui (changement de pathname). Route préchargée : aucun temps
 * mort visible ; route lente : le logo tient le centre au lieu de
 * s'échapper sur l'ancienne page. Le fondu d'arrivée du template (0,4 s)
 * se joue pendant la sortie du ruban.
 */

/** Durée totale de la traversée. La navigation part à mi-parcours.
 *  2,6 s → 1,0 s le 07/09/2026 (« 1 s c'est assez »), puis 1,7 s le
 *  20/10/2026 (« ça défile trop vite »). */
const TRAVEL_S = 1.7;
/** Inclinaison du ruban (et de sa trajectoire), en degrés. */
const TILT = 27;
/** Largeur du ruban à l'échelle 1, en fraction de la largeur d'écran : de
 *  l'écran en hauteur (téléphone, validé tel quel) à l'écran large, où il
 *  ne remplissait pas assez l'écran (20/10/2026). La FORME ne change pas :
 *  seules les dimensions suivent l'écran. */
const RIBBON_W_PORTRAIT = 0.72;
const RIBBON_W_WIDE = 1.08;
/** Échelle au départ (petit, à droite) et à l'arrivée (grand, à gauche).
 *  Le milieu (moment clé) vaut la moyenne : 1,25 depuis le 07/09/2026,
 *  ruban et logo plus gros à la demande du client. */
const SCALE_START = 0.5;
const SCALE_END = 2.0;
/** Échelle de référence : celle du moment clé (logo au centre). Le ruban et
 *  le logo sont DESSINÉS à cette taille, une seule fois ; pendant le vol, la
 *  carte graphique ne fait que les déplacer et les agrandir (aucun
 *  redessin), d'où la fluidité sur les appareils modestes (20/10/2026). */
const SCALE_REF = (SCALE_START + SCALE_END) / 2;

/** La silhouette des trois rubans, en masque du calque de reflet. */
const RIBBON_PATHS = [
  "M0 19 C120 40 200 82 420 37 L420 43 C200 108 120 72 0 51 Z",
  "M0 60 C120 78 230 60 420 28 L420 32 C230 72 120 90 0 72 Z",
  "M0 82 C130 100 240 26 420 20 L420 28 C240 70 130 144 0 128 Z",
];
const RIBBON_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 150' preserveAspectRatio='none'>${RIBBON_PATHS.map(
    (d) => `<path d='${d}'/>`,
  ).join("")}</svg>`,
)}")`;
/** Ralentissement autour du centre : 0 = vitesse uniforme, 1 = arrêt. */
const CENTER_SLOW = 0.5;
/** Attente maximale de la nouvelle page au centre avant de repartir. */
const ARRIVAL_MAX_S = 4;

/** Pointe épaisse du ruban en coordonnées locales du SVG (420 × 150). */
const TIP_LOCAL = { x: 10, y: 73 };

export function PageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const pathnameRef = useRef(pathname);
  /** Appelé dès que la nouvelle page est montée : libère le ruban. */
  const arrival = useRef<(() => void) | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
    const release = arrival.current;
    arrival.current = null;
    release?.();
  }, [pathname]);

  useEffect(() => {
    const locale = pathname.split("/")[1];
    if (!locale) return;
    const pages = ["", "/marque", "/qualite", "/univers", "/international", "/revendeurs", "/contact"];
    const run = () => pages.forEach((page) => router.prefetch(`/${locale}${page}`));
    // Safari n'a pas requestIdleCallback : simple délai à la place.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 2500);
    return () => clearTimeout(id);
    // Une fois par langue : les autres changements de page n'y changent rien.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname.split("/")[1]]);

  // Le portail n'existe qu'au navigateur : montage détecté en effet, cas
  // légitime de setState-en-effet (hydratation SSR).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  const { contextSafe } = useGSAP(
    () => {
      if (!root.current) return;
      // Au repos : rien à l'écran.
      gsap.set(".ribbon-wipe", { autoAlpha: 0 });
      gsap.set(".ribbon-wipe__logo", { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    },
    { scope: root, dependencies: [mounted] },
  );

  /* ---- Interception des clics de navigation interne. ---- */
  useEffect(() => {
    if (!mounted) return;

    const traverse = contextSafe((href: string) => {
      busy.current = true;
      const d = document.documentElement.dir === "rtl" ? -1 : 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const fly = ".ribbon-wipe__fly";
      const logo = ".ribbon-wipe__logo";
      gsap.killTweensOf([fly, logo]);

      /* ---- L'axe de vol : direction « avant » (vers le bas-gauche), en
         pixels, miroir en arabe. ---- */
      const rad = (TILT * Math.PI) / 180;
      const fwd = { x: -Math.cos(rad) * d, y: Math.sin(rad) };
      const center = { x: w / 2, y: h / 2 };

      // Du téléphone en hauteur (0) à l'écran large (1).
      const wide = Math.min(1, Math.max(0, w / h - 0.6));
      const ribbonW = RIBBON_W_PORTRAIT + (RIBBON_W_WIDE - RIBBON_W_PORTRAIT) * wide;
      // Longueur du ruban le long de l'axe, selon l'échelle.
      const length = (s: number) => ribbonW * w * s;
      const scaleAt = (u: number) => SCALE_START + (SCALE_END - SCALE_START) * u;

      // Distances signées le long de l'axe, 0 = centre de l'écran.
      // Départ : la pointe juste au-delà du bord (droit ou haut).
      const toEdge = Math.min(w / 2 / Math.cos(rad), h / 2 / Math.sin(rad));
      // Le point PILOTÉ est la pointe (le logo). Avec le ruban agrandi du
      // 20/10/2026, piloter la queue n'avait plus de solution : elle aurait
      // dû reculer pour amener le logo au centre. Elle ne recule qu'hors
      // écran, au tout début ; à l'écran, tout avance.
      const head0 = -(toEdge + 60);
      // Arrivée : la queue (et l'épaisseur du ruban) sortie par le bord opposé.
      const head1 = toEdge + 80 + 0.3 * length(SCALE_END) + length(SCALE_END);

      // Profil exponentiel H(u) = head0 + (head1 − head0)·(e^{ku} − 1)/(e^k − 1),
      // k choisi pour passer PILE au centre (0) à u = 0,5 ; vitesse > 0 partout.
      const ratio = -head0 / (head1 - head0);
      const k = ratio < 0.5 ? 2 * Math.log(1 / ratio - 1) : 0;
      const headAt = (u: number) =>
        head0 + (head1 - head0) * (k > 0 ? (Math.exp(k * u) - 1) / (Math.exp(k) - 1) : u);
      // Temps → progression, avec un creux de vitesse au centre.
      const progress = (p: number) => p + (CENTER_SLOW * Math.sin(2 * Math.PI * p)) / (2 * Math.PI);

      /* ---- Le ruban : origine des transformations sur sa pointe épaisse,
         posée à l'origine de la page — ensuite x/y = position de la
         pointe, et scale/rotation pivotent autour d'elle. ---- */
      const boxW = ribbonW * w * SCALE_REF;
      const boxH = (boxW * 150) / 420;
      const tipX = d === 1 ? TIP_LOCAL.x : 420 - TIP_LOCAL.x;
      const ox = (tipX / 420) * boxW;
      const oy = (TIP_LOCAL.y / 150) * boxH;

      const setFlyX = gsap.quickSetter(fly, "x", "px");
      const setFlyY = gsap.quickSetter(fly, "y", "px");
      // quickSetter ne connaît pas le raccourci « scale » (il n'agit que sur
      // les clés du cache de transformation) : scaleX et scaleY, séparément.
      const setFlySX = gsap.quickSetter(fly, "scaleX");
      const setFlySY = gsap.quickSetter(fly, "scaleY");
      const setLogoX = gsap.quickSetter(logo, "x", "px");
      const setLogoY = gsap.quickSetter(logo, "y", "px");
      const setLogoSX = gsap.quickSetter(logo, "scaleX");
      const setLogoSY = gsap.quickSetter(logo, "scaleY");

      // Le reflet : une lame de lumière qui traverse le calque masqué par la
      // silhouette du ruban — simple translation, aucun redessin.
      const setGlint = gsap.quickSetter(".ribbon-wipe__glint", "xPercent");
      const state = { p: 0 };
      const place = () => {
        const u = progress(state.p);
        const s = scaleAt(u);
        const dd = headAt(u);
        const x = center.x + fwd.x * dd;
        const y = center.y + fwd.y * dd;
        setFlyX(x);
        setFlyY(y);
        setFlySX(s / SCALE_REF);
        setFlySY(s / SCALE_REF);
        setLogoX(x);
        setLogoY(y);
        setLogoSX(s / SCALE_REF);
        setLogoSY(s / SCALE_REF);
        setGlint(-100 + 350 * u);
      };

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(".ribbon-wipe", { autoAlpha: 0 });
          busy.current = false;
        },
      });

      tl.set(
        fly,
        {
          left: -ox,
          top: -oy,
          width: boxW,
          transformOrigin: `${ox}px ${oy}px`,
          rotation: -TILT * d,
        },
        0,
      );
      tl.call(place, [], 0);
      tl.set(".ribbon-wipe", { autoAlpha: 1 }, 0);
      tl.set(logo, { autoAlpha: 1 }, 0);

      // Une seule traversée, un seul sens, sans palier : le temps avance
      // linéairement, la géométrie fait le reste.
      tl.to(state, { p: 1, duration: TRAVEL_S, ease: "none", onUpdate: place }, 0);

      // Moment clé : logo au centre, la nouvelle page se monte derrière.
      // Le ruban tient le centre tant qu'elle n'est pas là (garde-fou :
      // on repart quand même après ARRIVAL_MAX_S si la route ne répond pas).
      // addPause (et non call + pause) : la tête de lecture est ramenée
      // EXACTEMENT à TRAVEL_S / 2, donc le logo tient pile le centre.
      tl.addPause(TRAVEL_S / 2, () => {
        let released = false;
        const release = () => {
          if (released) return;
          released = true;
          guard.kill();
          if (tl.paused()) tl.play();
        };
        const guard = gsap.delayedCall(ARRIVAL_MAX_S, release);
        arrival.current = release;
        startTransition(() => router.push(href));
      });

      // Sécurité : la queue sort dans les tout derniers centièmes (profil
      // exponentiel) ; on éteint en 50 ms, juste à la fin, sans le voir.
      tl.to(".ribbon-wipe", { autoAlpha: 0, duration: 0.05, ease: "none" }, TRAVEL_S - 0.05);
    });

    function onClick(event: MouseEvent) {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as HTMLElement).closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/")) return;
      const [clean] = href.split("#");
      if (!clean || clean === pathnameRef.current) return;

      // Le ruban traverse ; la navigation part à mi-parcours.
      event.preventDefault();
      if (busy.current) return;
      traverse(href);
    }

    // En phase de CAPTURE : le <Link> de Next écoute sur l'ancre et
    // naviguerait avant nous ; capté ici d'abord, notre preventDefault le
    // fait renoncer, et c'est le ruban qui déclenche la navigation.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div ref={root} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200]">
      <div className="ribbon-wipe absolute inset-0 opacity-0">
        {/* Le ruban : sa pointe épaisse est l'origine des transformations ;
            x/y la déplacent le long de l'axe, scale la fait grossir. */}
        <div className="ribbon-wipe__fly absolute w-[72vw]">
          <svg
            viewBox="0 0 420 150"
            className="block w-full overflow-visible drop-shadow-[0_22px_34px_rgba(22,19,15,0.32)]"
            fill="none"
          >
            {/* Les trois rubans ondulés entrecroisés, effilés vers l'arrière,
                fins liserés entre eux — la forme de la maquette. */}
            {/* La même forme qu'avant, éclairée comme un satin : chaque
                ruban reçoit sa couleur modelée le long des plis (clair sur
                les bosses, sombre dans les creux), puis un voile qui bombe
                le tissu entre ses lisières. Le reflet qui glisse pendant le
                vol est un calque à part, juste après. */}
            <defs>
              <linearGradient id="ribbon-red" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0">
                <stop offset="0" stopColor="#B80B10" />
                <stop offset="0.18" stopColor="#F0262C" />
                <stop offset="0.42" stopColor="#C40D11" />
                <stop offset="0.58" stopColor="#8E070B" />
                <stop offset="0.78" stopColor="#E1141A" />
                <stop offset="1" stopColor="#A80A0E" />
              </linearGradient>
              <linearGradient id="ribbon-white" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0">
                <stop offset="0" stopColor="#E9E3DA" />
                <stop offset="0.22" stopColor="#FFFFFF" />
                <stop offset="0.5" stopColor="#D6CFC6" />
                <stop offset="0.74" stopColor="#FBF8F3" />
                <stop offset="1" stopColor="#E2DBD0" />
              </linearGradient>
              <linearGradient id="ribbon-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="0">
                <stop offset="0" stopColor="#D9860A" />
                <stop offset="0.2" stopColor="#FFB52E" />
                <stop offset="0.46" stopColor="#F49D0C" />
                <stop offset="0.62" stopColor="#BC7F0C" />
                <stop offset="0.82" stopColor="#FAC048" />
                <stop offset="1" stopColor="#C98A0B" />
              </linearGradient>
              {/* Le bombé : lisière haute éclairée, lisière basse dans l'ombre. */}
              <linearGradient id="ribbon-volume" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.32" />
                <stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="0.7" stopColor="#16130F" stopOpacity="0" />
                <stop offset="1" stopColor="#16130F" stopOpacity="0.28" />
              </linearGradient>
            </defs>
            <g className="ribbon-wipe__ribbons">
              {[
                { d: "M0 19 C120 40 200 82 420 37 L420 43 C200 108 120 72 0 51 Z", fill: "url(#ribbon-red)" },
                { d: "M0 60 C120 78 230 60 420 28 L420 32 C230 72 120 90 0 72 Z", fill: "url(#ribbon-white)" },
                { d: "M0 82 C130 100 240 26 420 20 L420 28 C240 70 130 144 0 128 Z", fill: "url(#ribbon-gold)" },
              ].map((band) => (
                <g key={band.fill}>
                  <path d={band.d} fill={band.fill} />
                  <path d={band.d} fill="url(#ribbon-volume)" />
                </g>
              ))}
            </g>
          </svg>
          {/* Le reflet satiné : calque masqué par la silhouette du ruban,
              la lame de lumière y glisse en simple translation. */}
          <div
            className="ribbon-wipe__sheen absolute inset-0 overflow-hidden rtl:-scale-x-100"
            style={{
              maskImage: RIBBON_MASK,
              WebkitMaskImage: RIBBON_MASK,
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
            }}
          >
            <div
              className="ribbon-wipe__glint absolute inset-y-0 left-0 w-[40%]"
              style={{
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 40%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0.38) 60%, rgba(255,255,255,0) 100%)",
              }}
            />
          </div>
        </div>
        {/* Le logo : élément séparé, jamais tourné, posé à chaque frame sur
            la pointe du ruban ; il grossit avec lui. Dessiné à sa taille du
            moment clé (SCALE_REF) : 140 / 200 / 240 px. */}
        <div className="ribbon-wipe__logo fixed left-0 top-0">
          <Image
            src="/brand/logo.png"
            alt=""
            width={512}
            height={487}
            priority
            className="h-[8.75rem] w-auto drop-shadow-[0_4px_18px_rgba(22,19,15,0.4)] md:h-[12.5rem] lg:h-60"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
