import { initials, inkOn } from "@/lib/monogram";

export function Monogram({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="display grid shrink-0 place-items-center rounded-[12px] tracking-[-0.02em]"
      style={{ background: color, color: inkOn(color), width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}
