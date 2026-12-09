/** Logo Mémoria : huit fils de couleurs (une par communauté) qui dessinent un M. */
const BARS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
const H = [20, 13, 8, 13, 13, 8, 13, 20];

export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <rect width="26" height="26" rx="7" fill="#191919" />
      {BARS.map((c, i) => (
        <rect key={i} x={3.6 + i * 2.5} y={23 - H[i] - 0.5} width="1.6" height={H[i]} rx="0.8" fill={c} />
      ))}
    </svg>
  );
}

export function Logo({ sub = true }: { sub?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className="block text-[16px] font-bold tracking-tight">Mémoria</span>
        {sub && <span className="mt-0.5 block text-[11px] text-ink-2">Communautés · IFT</span>}
      </span>
    </span>
  );
}
