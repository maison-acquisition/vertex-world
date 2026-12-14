/**
 * Drapeaux miniatures des langues, en SVG inline — demande du client : des
 * logos plutôt que des codes « FR / AR / EN ».
 *
 * Windows n'affiche pas les emojis de drapeaux (il montre les lettres) :
 * les dessiner est la seule voie fiable.
 */

type FlagProps = { className?: string };

const base = "h-4 w-6 rounded-[3px]";

/** Français — tricolore. */
export function FlagFr({ className = base }: FlagProps) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="10" height="20" fill="#0055A4" />
      <rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#EF4135" />
    </svg>
  );
}

/** العربية — drapeau saoudien (langue arabe, demande du client). */
export function FlagSa({ className = base }: FlagProps) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="20" fill="#165d31" />
      <text
        x="15"
        y="9.5"
        textAnchor="middle"
        fontSize="5.2"
        fill="#fff"
        fontFamily="'Segoe UI', Tahoma, sans-serif"
      >
        لا إله إلا الله
      </text>
      {/* Le sabre, sous la chahada. */}
      <path d="M5.5 13.5h17.5l1.4.9-1.4.9H7z" fill="#fff" />
      <circle cx="5" cy="14.4" r="0.9" fill="#fff" />
    </svg>
  );
}

/** English — Union Jack simplifié. */
export function FlagGb({ className = base }: FlagProps) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" strokeWidth="2" />
      <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6.5" />
      <path d="M15 0v20M0 10h30" stroke="#C8102E" strokeWidth="4" />
    </svg>
  );
}

export const FLAGS = { fr: FlagFr, ar: FlagSa, en: FlagGb } as const;
