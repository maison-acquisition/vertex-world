/**
 * Les drapeaux des huit implantations, simplifiés mais reconnaissables,
 * pour le carrousel de la page International.
 */

type FlagProps = { className?: string };

const base = "h-10 w-[60px] rounded-md shadow-sm";

function Frame({ children, className = base }: { children: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 60 40" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path
    d={`m${x} ${y - r} ${r * 0.588} ${r * 1.81} ${-r * 1.539} ${-r * 1.118} ${r * 1.902} 0 ${-r * 1.539} ${r * 1.118}z`}
    fill={fill}
  />
);

export const WORLD_FLAGS: Record<string, (p: FlagProps) => React.ReactElement> = {
  dz: ({ className = base }) => (
    <Frame className={className}>
      <rect width="30" height="40" fill="#006233" />
      <rect x="30" width="30" height="40" fill="#fff" />
      <circle cx="32" cy="20" r="10" fill="#D21034" />
      <circle cx="36" cy="20" r="8.2" fill="#fff" />
      <Star x={36} y={20} r={4} fill="#D21034" />
    </Frame>
  ),
  jo: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="13.3" fill="#000" />
      <rect y="13.3" width="60" height="13.3" fill="#fff" />
      <rect y="26.6" width="60" height="13.4" fill="#007A3D" />
      <path d="M0 0v40l26-20z" fill="#CE1126" />
      <Star x={10} y={20} r={3.4} fill="#fff" />
    </Frame>
  ),
  tn: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="40" fill="#E70013" />
      <circle cx="30" cy="20" r="11" fill="#fff" />
      <circle cx="30" cy="20" r="8.2" fill="#E70013" />
      <circle cx="32.5" cy="20" r="6.6" fill="#fff" />
      <Star x={33} y={20} r={3.4} fill="#E70013" />
    </Frame>
  ),
  iq: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="13.3" fill="#CE1126" />
      <rect y="13.3" width="60" height="13.3" fill="#fff" />
      <rect y="26.6" width="60" height="13.4" fill="#000" />
      <text x="30" y="24" textAnchor="middle" fontSize="9" fill="#007A3D" fontFamily="serif">
        الله أكبر
      </text>
    </Frame>
  ),
  ae: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="13.3" fill="#00732F" />
      <rect y="13.3" width="60" height="13.3" fill="#fff" />
      <rect y="26.6" width="60" height="13.4" fill="#000" />
      <rect width="16" height="40" fill="#FF0000" />
    </Frame>
  ),
  ma: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="40" fill="#C1272D" />
      <path
        d="m30 11 2.6 8h8.4l-6.8 5 2.6 8-6.8-5-6.8 5 2.6-8-6.8-5h8.4z"
        fill="none"
        stroke="#006233"
        strokeWidth="2"
      />
    </Frame>
  ),
  ca: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="40" fill="#fff" />
      <rect width="15" height="40" fill="#FF0000" />
      <rect x="45" width="15" height="40" fill="#FF0000" />
      <path
        d="m30 8 2 5 4-2-1.5 5 5 .5-4 3.5 2 4.5-5.5-1.5L30 29l-2-5.5L22.5 25l2-4.5-4-3.5 5-.5-1.5-5 4 2z"
        fill="#FF0000"
      />
    </Frame>
  ),
  cn: ({ className = base }) => (
    <Frame className={className}>
      <rect width="60" height="40" fill="#EE1C25" />
      <Star x={13} y={13} r={6} fill="#FFFF00" />
      <Star x={24} y={6} r={2} fill="#FFFF00" />
      <Star x={27} y={12} r={2} fill="#FFFF00" />
      <Star x={27} y={19} r={2} fill="#FFFF00" />
      <Star x={24} y={25} r={2} fill="#FFFF00" />
    </Frame>
  ),
};

/** L'ordre des implantations dans les dictionnaires. */
export const BRANCH_FLAGS = ["dz", "jo", "tn", "iq", "ae", "ma", "ca", "cn"] as const;
