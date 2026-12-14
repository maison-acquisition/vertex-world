/**
 * Les bandeaux de marque du haut et du bas de page, relevés sur la maquette
 * de l'ancien site du client (exigence du client : « exactement le même »).
 *
 * EN-TÊTE — repère de 52 de haut : bande grise 0-11, blanc 11-20, rouge
 * 20-50, liseré blanc 50-52. Au centre, le gris plonge en diagonale (coude
 * arrondi), tout droit jusqu'au bas du bandeau ; les
 * deux diagonales ne se rejoignent PAS : elles laissent un entonnoir ouvert
 * où se loge le logo, sur le fond à griffonnages. Le rouge s'arrête en biais,
 * parallèle au gris, séparé de lui par le blanc.
 *
 * PIED DE PAGE — repère 190 × 77,9 dans l'unité de l'en-tête : il vient se
 * loger sous l'en-tête en fin de page et son V complète celui du haut, tel
 * que dessiné sur le PDF du client (voir FooterChevron).
 *
 * Côtés extensibles (`BandFill`, `FooterFill`) et centres (SVG de largeur
 * fixe) partagent le même repère et les mêmes teintes : ils se raccordent au
 * pixel.
 */

const GREY_TOP = "#7E8083";
const GREY_LOW = "#5E6063";

function Paints({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E8262C" />
        <stop offset="0.6" stopColor="#DC1C22" />
        <stop offset="1" stopColor="#C4141A" />
      </linearGradient>
      <linearGradient id={`${id}-grey`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={GREY_TOP} />
        <stop offset="1" stopColor={GREY_LOW} />
      </linearGradient>
    </defs>
  );
}

/* ------------------------------ En-tête ------------------------------ */

/** Le coude : le gris quitte l'horizontale à x = 16 et plonge en se redressant légèrement. */
const BEND_X = 16;
/**
 * La plongée : depuis le coude jusqu'en bas du bandeau, où le liseré blanc la
 * coupe net, avec une légère courbe qui la redresse vers le bas (retours
 * client du 03/12 : « les traits du V vont vers le bas », « une mini
 * courbe »).
 */
const DIVE = "Q59.5 35.5 77.9 58.5";

function HeaderHalf({ id }: { id: string }) {
  return (
    <>
      {/* Le rouge, bordé par la plongée elle-même (le blanc le recouvre
          ensuite) : sa coupe suit donc la même courbe. */}
      <path
        d={`M-10 5.5 H${BEND_X} ${DIVE} L-10 58.5 Z`}
        fill={`url(#${id}-redband-fill)`}
        clipPath={`url(#${id}-redband)`}
      />
      {/* Le blanc qui borde le gris des deux côtés (déborde de 9). */}
      <path
        d={`M-10 5.5 H${BEND_X} ${DIVE}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="29"
        strokeLinejoin="round"
      />
      {/* Le gris : à plat sur l'horizontale, en dégradé vers l'argent sur la
          plongée (le bout arrondi de la plongée fait le coude). */}
      <path d={`M-10 5.5 H${BEND_X}`} stroke={`url(#${id}-flat)`} strokeWidth="11" />
      <path
        d={`M${BEND_X} 5.5 ${DIVE}`}
        fill="none"
        stroke={`url(#${id}-dive)`}
        strokeWidth="11"
      />
      {/* Le coude : un rond aux couleurs du gris à plat, pour qu'aucune
          bosse de teinte ne trahisse le raccord. */}
      <circle cx={BEND_X} cy="5.5" r="5.5" fill={`url(#${id}-flat)`} />
    </>
  );
}

export function HeaderChevron({ className = "" }: { className?: string }) {
  const id = "hc";
  return (
    <svg
      viewBox="0 0 190 52"
      aria-hidden="true"
      focusable="false"
      className={`block shrink-0 ${className}`}
    >
      <Paints id={id} />
      <defs>
        <linearGradient
          id={`${id}-flat`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="11"
        >
          <stop offset="0" stopColor={GREY_TOP} />
          <stop offset="1" stopColor={GREY_LOW} />
        </linearGradient>
        <linearGradient
          id={`${id}-dive`}
          gradientUnits="userSpaceOnUse"
          x1={BEND_X}
          y1="5.5"
          x2="70"
          y2="50"
        >
          <stop offset="0" stopColor="#6E7073" />
          <stop offset="0.55" stopColor="#A4A7AB" />
          <stop offset="1" stopColor="#85888C" />
        </linearGradient>
        <clipPath id={`${id}-redband`}>
          <rect x="-20" y="20" width="230" height="30" />
        </clipPath>
        {/* Le rouge du centre calé sur la bande 20-50 en coordonnées réelles,
            comme les côtés (BandFill) : en « boîte englobante », il s'étalait
            sur 5,5-58,5 et un filet de teinte trahissait le raccord. */}
        <linearGradient id={`${id}-redband-fill`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="50">
          <stop offset="0" stopColor="#E8262C" />
          <stop offset="0.6" stopColor="#DC1C22" />
          <stop offset="1" stopColor="#C4141A" />
        </linearGradient>
      </defs>
      <HeaderHalf id={id} />
      <g transform="translate(190 0) scale(-1 1)">
        <HeaderHalf id={id} />
      </g>
      {/* Le liseré blanc du bas, qui coupe net les deux plongées : c'est le
          haut du trait blanc du milieu une fois le pied amarré (PDF client). */}
      <rect y="50" width="190" height="2" fill="#FFFFFF" />
    </svg>
  );
}

/** Les côtés extensibles de l'en-tête, étirés en largeur seulement. */
export function BandFill({ id }: { id: string }) {
  // Un identifiant par copie : un dégradé défini dans un bloc masqué
  // (display: none) ne s'affiche plus nulle part dans Chrome.
  return (
    <svg
      viewBox="0 0 10 52"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <Paints id={id} />
      <rect width="10" height="52" fill="#FFFFFF" />
      <rect width="10" height="11" fill={`url(#${id}-grey)`} />
      <rect y="20" width="10" height="30" fill={`url(#${id}-red)`} />
    </svg>
  );
}

/* ---------------------------- Pied de page ---------------------------- */

/*
 * Le V du pied COMPLÈTE celui de l'en-tête (clôture au défilement), d'après
 * le PDF du client du 10/12 (« sit web ») : ses courbes en sont relevées
 * point par point et posées dans l'unité de l'en-tête (u = hauteur du bandeau
 * / 52, centre à x = 95, échelle 1 pt du PDF = 1,37 u).
 *
 * Repère 190 × F_H : rouge F_TOP-F_BOT (F_TOP = 0 : PLUS AUCUN trait blanc
 * entre les deux V, demande du client du 13/12 ; le pied amarré recouvre le
 * liseré 50-52 de l'en-tête, son y = 0 tombe sur le y = 50 du haut) où les branches argentées se rejoignent en tige
 * coupée net au bas du rouge, liseré blanc F_BOT-F_H.
 *
 * Chaque bord repart à l'abscisse et avec la pente qu'il avait au bas du
 * rouge de l'en-tête (y = 50), relevées au pixel sur le rendu (13/12) : bord
 * rouge 49,73 pente 1,10, argent ext. 62,79 pente 1,00, argent int. 77,92
 * pente 0,89. Chaque bord d'un trait courbe épais a SA pente : ne pas les
 * « corriger » vers celle de l'axe (0,945), ça crée un cran — bord du rouge 49,73, argent ext. 62,79,
 * argent int. 77,92.
 */
const F_TOP = 0;
const F_BOT = 61.42;
const F_H = 67.9;

/** Moitié gauche → path complet par symétrie autour de x = 95. */
const mx = (x: number) => +(190 - x).toFixed(2);
type Pt = [number, number];
const RED_EDGE: Pt[] = [[49.73,0],[58.71,8.18],[64.3,17.23],[70.67,29.5],[76.24,40.26],[79.11,49.36],[80.01,61.42]];
const SILVER_OUT: Pt[] = [[62.79,0],[70.19,7.37],[73.2,15.72],[77.96,26.46],[83.22,38.31],[85.82,48.19],[86.6,61.42]];
const SILVER_IN: Pt[] = [[77.92,0],[88.41,11.85],[91.34,25.1],[95,39.48]];

/**
 * Une fois amarré (`.fband[data-amarre]`, FbandDock), le pied déborde de LIP
 * au-dessus de son cadre (svg en overflow visible, globals.css) et
 * recouvre le liseré blanc de l'en-tête : sinon le bord adouci du pied laisse
 * voir un filet clair au raccord. Chaque bord y prolonge sa pente de départ.
 */
const LIP = 2;
// Chaque couche monte d'une unité de plus que celle qu'elle recouvre (rouge,
// puis blanc, puis argent) : aucun bord adouci ne transparaît en filet.
// Le blanc ne déborde que sur ses deux bandes, pas dans le creux du V.
const up = (e: Pt[], h = LIP + 1): Pt => [+(e[0][0] - (h * (e[1][0] - e[0][0])) / (e[1][1] - e[0][1])).toFixed(2), -h];

const p = ([x, y]: Pt) => `${x} ${y}`;
const m = ([x, y]: Pt) => `${mx(x)} ${y}`;
/** Les segments cubiques d'un bord, dans le sens donné. */
const fwd = (e: Pt[], f: (q: Pt) => string) =>
  e.slice(1).reduce((acc, q, i) => acc + (i % 3 === 0 ? " C" : " ") + f(q), "");
const rev = (e: Pt[], f: (q: Pt) => string) => fwd([...e].reverse(), f);

/** Le blanc qui borde l'argent (et remplit le creux du V). */
// Il descend d'une unité dans le liseré du bas : le bord anti-crénelé du
// rouge ne laisse aucun filet.
const WHITE_OUT = `M${p(up(RED_EDGE))} L${p(RED_EDGE[0])}${fwd(RED_EDGE, p)} V${F_BOT + 1} H${mx(RED_EDGE.at(-1)![0])} V${F_BOT} L${m(RED_EDGE.at(-1)!)}${rev(RED_EDGE, m)} L${m(up(RED_EDGE))} L${m(up(SILVER_OUT))} L${m(SILVER_OUT[0])} L${p(SILVER_OUT[0])} L${p(up(SILVER_OUT))} Z`;
/**
 * Le rouge du débordement, de chaque côté seulement (il passe d'une unité sous
 * le blanc). Rien ne déborde dans le creux du V : la pointe du logo, réduit,
 * y descend jusqu'au bas du rouge de l'en-tête.
 */
const RED_LIP = `M-1 ${-LIP} H${up(RED_EDGE, LIP)[0] + 1} L${RED_EDGE[0][0] + 1} 0.5 H-1 Z M191 ${-LIP} H${mx(up(RED_EDGE, LIP)[0] + 1)} L${mx(RED_EDGE[0][0] + 1)} 0.5 H191 Z`;
/** L'argent : deux branches qui se rejoignent en tige, creux en V au-dessus. */
const SILVER = `M${p(SILVER_OUT[0])}${fwd(SILVER_OUT, p)} V${F_BOT + 1} H${mx(SILVER_OUT.at(-1)![0])} V${F_BOT} L${m(SILVER_OUT.at(-1)!)}${rev(SILVER_OUT, m)} L${m(SILVER_IN[0])}${fwd(SILVER_IN, m)}${rev(SILVER_IN, p)} Z`;
/**
 * Le débordement de l'argent (amarré seulement) : il prolonge les branches de
 * l'en-tête AVEC LEUR DÉGRADÉ (diagonal, voir HeaderChevron) ; en gris uni il
 * faisait un palier visible au-dessus du raccord (photo du client, 13/12).
 * Il descend d'une demi-unité sur l'argent du pied, de même teinte au raccord.
 */
const lipDown = (e: Pt[]): Pt => [+(e[0][0] + (0.5 * (e[1][0] - e[0][0])) / (e[1][1] - e[0][1])).toFixed(2), 0.5];
const SILVER_LIP_L = `M${p(up(SILVER_OUT, LIP + 2))} L${p(lipDown(SILVER_OUT))} L${p(lipDown(SILVER_IN))} L${p(up(SILVER_IN, LIP + 2))} Z`;
const SILVER_LIP_R = `M${m(up(SILVER_OUT, LIP + 2))} L${m(lipDown(SILVER_OUT))} L${m(lipDown(SILVER_IN))} L${m(up(SILVER_IN, LIP + 2))} Z`;

export function FooterChevron({ className = "" }: { className?: string }) {
  const id = "fc";
  return (
    <svg
      viewBox={`0 0 190 ${F_H}`}
      aria-hidden="true"
      focusable="false"
      className={`block shrink-0 ${className}`}
    >
      <FooterPaints id={id} />
      <defs>
        {/* Au raccord, la teinte des branches du haut (#85888C), puis
            l'argent s'éclaircit vers le bas de la tige, comme sur le PDF. */}
        <linearGradient id={`${id}-silver`} gradientUnits="userSpaceOnUse" x1="0" y1={F_TOP} x2="0" y2={F_BOT}>
          <stop offset="0" stopColor="#85888C" />
          <stop offset="0.55" stopColor="#ABAEB1" />
          <stop offset="1" stopColor="#D2D4D6" />
        </linearGradient>
        {/* Le dégradé des branches de l'en-tête, dans le repère du pied
            (y du pied = y de l'en-tête − 50), et son miroir. */}
        <linearGradient id={`${id}-dive-l`} gradientUnits="userSpaceOnUse" x1="16" y1="-44.5" x2="70" y2="0">
          <stop offset="0" stopColor="#6E7073" />
          <stop offset="0.55" stopColor="#A4A7AB" />
          <stop offset="1" stopColor="#85888C" />
        </linearGradient>
        <linearGradient id={`${id}-dive-r`} gradientUnits="userSpaceOnUse" x1="174" y1="-44.5" x2="120" y2="0">
          <stop offset="0" stopColor="#6E7073" />
          <stop offset="0.55" stopColor="#A4A7AB" />
          <stop offset="1" stopColor="#85888C" />
        </linearGradient>
      </defs>
      <rect y={F_TOP} width="190" height={F_BOT - F_TOP} fill={`url(#${id}-red)`} />
      <path d={RED_LIP} fill={`url(#${id}-redtop)`} />
      <path d={WHITE_OUT} fill="#FFFFFF" />
      <path d={SILVER} fill={`url(#${id}-silver)`} />
      <path d={SILVER_LIP_L} fill={`url(#${id}-dive-l)`} />
      <path d={SILVER_LIP_R} fill={`url(#${id}-dive-r)`} />
      <rect y={F_BOT} width="190" height={F_H - F_BOT} fill="#FFFFFF" />
    </svg>
  );
}

/** Le rouge du pied, en coordonnées réelles : centre et côtés au même ton. */
function FooterPaints({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-red`} gradientUnits="userSpaceOnUse" x1="0" y1={F_TOP} x2="0" y2={F_BOT}>
        <stop offset="0" stopColor="#C4141A" />
        <stop offset="1" stopColor="#A80E13" />
      </linearGradient>
      {/* Le rouge de l'en-tête (bande 20-50) prolongé dans le débordement. */}
      <linearGradient id={`${id}-redtop`} gradientUnits="userSpaceOnUse" x1="0" y1="-30" x2="0" y2="0">
        <stop offset="0" stopColor="#E8262C" />
        <stop offset="0.6" stopColor="#DC1C22" />
        <stop offset="1" stopColor="#C4141A" />
      </linearGradient>
    </defs>
  );
}

/** Les côtés extensibles du pied de page. */
export function FooterFill({ id }: { id: string }) {
  return (
    <svg
      viewBox={`0 0 10 ${F_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <FooterPaints id={id} />
      <rect y={F_BOT} width="10" height={F_H - F_BOT} fill="#FFFFFF" />
      <rect y={F_TOP} width="10" height={F_BOT - F_TOP} fill={`url(#${id}-red)`} />
      <rect y={F_TOP - LIP} width="10" height={LIP + 0.5} fill={`url(#${id}-redtop)`} />
    </svg>
  );
}
/**
 * Le fond « cahier de griffonnages » du haut de l'en-tête : fournitures
 * dessinées au trait gris clair, en motif répété. Purement décoratif.
 */
export function SchoolDoodles({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" className={`pointer-events-none ${className}`}>
      <defs>
        <pattern id="doodles" width="240" height="64" patternUnits="userSpaceOnUse">
          <g
            fill="none"
            stroke="#C9CDD2"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Crayon */}
            <g transform="translate(10 14) rotate(-30)">
              <rect x="0" y="0" width="26" height="7" rx="1" />
              <path d="M26 0 L33 3.5 L26 7" />
              <path d="M0 0 V7 M-3 0.5 H0 M-3 6.5 H0 M-3 0.5 V6.5" />
            </g>
            {/* Règle */}
            <g transform="translate(52 40) rotate(12)">
              <rect x="0" y="0" width="34" height="8" rx="1" />
              <path d="M5 0 V3 M10 0 V4.5 M15 0 V3 M20 0 V4.5 M25 0 V3 M30 0 V4.5" />
            </g>
            {/* Livre ouvert */}
            <g transform="translate(96 10)">
              <path d="M0 3 Q8 0 15 3 V18 Q8 15 0 18 Z" />
              <path d="M15 3 Q22 0 30 3 V18 Q22 15 15 18" />
            </g>
            {/* Ampoule */}
            <g transform="translate(146 30)">
              <path d="M7 0 A7 7 0 0 1 11 12.5 V16 H3 V12.5 A7 7 0 0 1 7 0 Z" />
              <path d="M4 19 H10" />
            </g>
            {/* Trombone */}
            <g transform="translate(176 8) rotate(20)">
              <path d="M3 18 V4 A3 3 0 0 1 9 4 V20 A4.5 4.5 0 0 1 0 20 V7" />
            </g>
            {/* Étoile */}
            <path
              transform="translate(206 32)"
              d="M8 0 L10.2 5.3 L16 5.8 L11.6 9.6 L13 15.2 L8 12.2 L3 15.2 L4.4 9.6 L0 5.8 L5.8 5.3 Z"
            />
            {/* Équerre */}
            <g transform="translate(118 40)">
              <path d="M0 0 V18 H18 Z" />
              <path d="M4 9 V14 H9 Z" />
            </g>
            {/* Ciseaux */}
            <g transform="translate(20 40)">
              <circle cx="3.5" cy="14" r="3.5" />
              <circle cx="13.5" cy="14" r="3.5" />
              <path d="M5.5 11.5 L14 0 M11.5 11.5 L3 0" />
            </g>
            {/* Petit avion de papier */}
            <path transform="translate(212 6)" d="M0 8 L20 0 L13 16 L10 10 Z M10 10 L20 0" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#doodles)" />
    </svg>
  );
}
