import { commitmentPace, type CommitmentPace } from "@/lib/convention-extras";

const PACE: Record<CommitmentPace, { label: string; bar: string; text: string; mark: string }> = {
  tenu: { label: "engagement tenu", bar: "bg-good", text: "text-good", mark: "●" },
  rythme: { label: "dans le rythme", bar: "bg-ink", text: "text-ink-2", mark: "○" },
  retard: { label: "en retard sur le rythme", bar: "bg-[#e3a21a]", text: "text-warn", mark: "▲" },
};

/**
 * « 3 réalisés sur 4 cette année », avec une jauge. Le rythme est écrit en toutes lettres,
 * la couleur ne porte jamais seule l'information.
 */
export function CommitmentMeter({
  c,
  today,
  compact = false,
}: {
  c: { done: number; target: number; periodStart: string; periodEnd: string };
  today: string;
  compact?: boolean;
}) {
  const pace = PACE[commitmentPace(c, today)];
  const when = today > c.periodEnd ? "sur sa dernière année" : today < c.periodStart ? "sur sa première année" : "cette année";
  const pct = Math.min(100, Math.round((c.done / c.target) * 100));
  return (
    <div className={compact ? "min-w-[150px]" : ""}>
      <p className={compact ? "text-[13.5px]" : "text-[15px]"}>
        <b className="tnum font-semibold">{c.done}</b> réalisé{c.done > 1 ? "s" : ""} sur <b className="tnum font-semibold">{c.target}</b> {when}
      </p>
      <div
        className={`${compact ? "my-1 h-1.5" : "my-2 h-2"} overflow-hidden rounded-full bg-[#ecebe7] print-exact`}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={c.target}
        aria-valuenow={c.done}
        aria-label={`Engagement : ${c.done} sur ${c.target}`}
      >
        <div className={`h-full rounded-full ${pace.bar}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`text-[12px] font-semibold ${pace.text}`}>
        <span aria-hidden>{pace.mark}</span> {pace.label}
      </p>
    </div>
  );
}
