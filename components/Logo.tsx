/**
 * Logo Mémoria « le fil » : une ligne continue dessine un M ;
 * ses nœuds colorés sont des événements (couleurs des communautés).
 * En petite taille, trait épaissi et trois nœuds seulement, pour rester lisible.
 */
const NODES = [
  { x: 6, y: 9, c: "#257de0" },
  { x: 18, y: 23, c: "#f47230" },
  { x: 30, y: 9, c: "#00b894" },
  { x: 42, y: 23, c: "#ee7fac" },
  { x: 54, y: 9, c: "#f2a600" },
];

export function LogoMark({ size = 30, color = "#15150f" }: { size?: number; color?: string }) {
  const small = size < 24;
  const nodes = small ? NODES.filter((_, i) => i % 2 === 0) : NODES;
  const r = small ? 5 : 3.2;
  return (
    <svg width={size * 1.5} height={size} viewBox="0 0 60 40" aria-hidden="true" className="shrink-0">
      <path
        d="M6 34V9l12 14L30 9l12 14L54 9v25"
        fill="none"
        stroke={color}
        strokeWidth={small ? 5 : 3.2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {nodes.map((n) => (
        <circle key={n.x} cx={n.x} cy={n.y} r={r} fill={n.c} />
      ))}
    </svg>
  );
}

export function Logo({ sub = true, inverted = false }: { sub?: boolean; inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={22} color={inverted ? "#ffffff" : "#15150f"} />
      <span className="leading-none">
        <span className={`serif block text-[22px] leading-none ${inverted ? "text-white" : "text-ink"}`}>Mémoria</span>
        {sub && (
          <span className={`mt-1 block text-[10.5px] font-semibold uppercase tracking-[.12em] ${inverted ? "text-white/60" : "text-ink-3"}`}>
            Communautés · IFT
          </span>
        )}
      </span>
    </span>
  );
}
