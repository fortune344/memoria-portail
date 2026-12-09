"use client";
import { useMemo, useRef, useState } from "react";

/* Graphiques SVG légers (aucune bibliothèque) — encre neutre, marques fines, survol avec infobulle. */

const INK = "#191919";
const INK2 = "#5f5f5f";
const GRID = "#ecebe7";
const AXIS = "#c2c2c2";

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const monthLabel = (k: string) => `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`;
const nf = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function Tooltip({ x, y, children, width }: { x: number; y: number; children: React.ReactNode; width: number }) {
  const left = Math.min(Math.max(x, 80), width - 80);
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-3 py-2 text-[12px] leading-snug text-white shadow-lg"
      style={{ left, top: y - 8 }}
    >
      {children}
    </div>
  );
}

/* ───────── Colonnes mensuelles (une série : participants) ───────── */

export type MonthPoint = { month: string; events: number; participants: number; youth: number; women: number };

export function MonthlyColumns({ data, height = 220 }: { data: MonthPoint[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const pad = { l: 40, r: 8, t: 12, b: 26 };
  const max = niceMax(Math.max(...data.map((d) => d.participants), 1));
  const iw = W - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const band = iw / Math.max(data.length, 1);
  const bw = Math.min(24, band * 0.62);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const current = new Date().toISOString().slice(0, 7);
  const every = data.length > 18 ? 3 : data.length > 10 ? 2 : 1;

  return (
    <div ref={ref} className="relative">
      <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label="Participants par mois">
        {ticks.map((t) => {
          const y = pad.t + ih - (t / max) * ih;
          return (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke={t === 0 ? AXIS : GRID} strokeWidth={1} />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize={11} fill={INK2} className="tnum">
                {nf(t)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.participants / max) * ih;
          const x = pad.l + i * band + (band - bw) / 2;
          const y = pad.t + ih - h;
          const r = Math.min(4, h / 2);
          const isCur = d.month === current;
          return (
            <g key={d.month}>
              {h > 0 && (
                <path
                  d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${y + h} Z`}
                  fill={isCur ? "#257de0" : hover === i ? INK : "#4a4a4a"}
                  opacity={hover === null || hover === i ? 1 : 0.55}
                />
              )}
              {i % every === 0 && (
                <text x={x + bw / 2} y={height - 8} textAnchor="middle" fontSize={11} fill={INK2}>
                  {monthLabel(d.month)}
                </text>
              )}
              <rect
                x={pad.l + i * band}
                y={pad.t}
                width={band}
                height={ih}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          );
        })}
      </svg>
      {hover !== null && ref.current && (
        <Tooltip
          width={ref.current.clientWidth}
          x={((pad.l + hover * band + band / 2) / W) * ref.current.clientWidth}
          y={((pad.t + ih - (data[hover].participants / max) * ih) / W) * ref.current.clientWidth}
        >
          <p className="font-semibold capitalize">{monthLabel(data[hover].month)}</p>
          <p>{nf(data[hover].participants)} participants · {data[hover].events} évén.</p>
          <p className="text-white/70">
            {nf(data[hover].youth)} jeunes · {nf(data[hover].women)} femmes
          </p>
        </Tooltip>
      )}
    </div>
  );
}

/* ───────── Jauge de part (jeunes, femmes) ───────── */

export function ShareMeter({ label, part, total, color = "#257de0", track = "#cce3fd", note }: {
  label: string;
  part: number;
  total: number;
  color?: string;
  track?: string;
  note?: string;
}) {
  const p = total > 0 ? Math.round((part / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-[14px] text-ink-2">{label}</span>
        <span className="text-[22px] font-semibold tracking-tight">{p} %</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: track }} role="meter" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full" style={{ width: `${p}%`, background: color }} />
      </div>
      <p className="mt-1.5 text-[12px] text-ink-3">
        {nf(part)} sur {nf(total)} participants{note ? ` · ${note}` : ""}
      </p>
    </div>
  );
}

/* ───────── Barres horizontales par communauté (couleur = identité) ───────── */

export function CommunityBars({ data }: { data: { id: string; name: string; color: string; participants: number; events: number }[] }) {
  const max = Math.max(...data.map((d) => d.participants), 1);
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.id} title={`${d.name} : ${nf(d.participants)} participants, ${d.events} événements`}>
          <div className="mb-1 flex items-center justify-between gap-2 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
              <span className="truncate">{d.name}</span>
            </span>
            <span className="tnum shrink-0 font-semibold">{nf(d.participants)}</span>
          </div>
          <div className="h-2.5 w-full rounded-r bg-transparent">
            <div className="h-full rounded-r-[4px]" style={{ width: `${(d.participants / max) * 100}%`, background: d.color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ───────── Le fil de mémoire : chaque événement est un fil ───────── */

export type StripEvent = {
  id: string;
  title: string;
  startsAt: string;
  participants: number;
  status: string;
  communityId: string;
  communityName: string;
  color: string;
};

export function MemoryStrip({
  events,
  from,
  to,
  height = 150,
  legend = true,
  dark = false,
  hrefBase,
  nowISO,
}: {
  events: StripEvent[];
  from: string;
  to: string;
  height?: number;
  legend?: boolean;
  dark?: boolean;
  hrefBase?: string;
  nowISO?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<StripEvent | null>(null);
  const [focusC, setFocusC] = useState<string | null>(null);
  const W = 1000;
  const t0 = Date.parse(from);
  const t1 = Date.parse(to);
  const max = Math.max(...events.map((e) => e.participants), 20);
  const base = height - 22;
  const xOf = (d: string) => ((Date.parse(d) - t0) / (t1 - t0)) * (W - 20) + 10;
  const now = nowISO ? Date.parse(nowISO) : t0;
  const nowX = now > t0 && now < t1 ? xOf(new Date(now).toISOString()) : null;

  const communities = useMemo(() => {
    const m = new Map<string, { id: string; name: string; color: string }>();
    events.forEach((e) => m.set(e.communityId, { id: e.communityId, name: e.communityName, color: e.color }));
    return [...m.values()];
  }, [events]);

  const months = useMemo(() => {
    const out: { x: number; label: string; year: boolean }[] = [];
    const d = new Date(t0);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    while (d.getTime() < t1) {
      out.push({ x: xOf(d.toISOString()), label: d.getUTCMonth() === 0 ? String(d.getUTCFullYear()) : MONTHS[d.getUTCMonth()], year: d.getUTCMonth() === 0 });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const ink2 = dark ? "rgba(255,255,255,.55)" : INK2;
  const grid = dark ? "rgba(255,255,255,.12)" : GRID;

  return (
    <div>
      <div ref={ref} className="relative">
        <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label="Chronologie des événements">
          {months.map((m) => (
            <g key={m.x}>
              <line x1={m.x} x2={m.x} y1={8} y2={base} stroke={grid} strokeWidth={m.year ? 1.5 : 1} />
              <text x={m.x + 3} y={height - 6} fontSize={11} fill={ink2} fontWeight={m.year ? 600 : 400}>
                {m.label}
              </text>
            </g>
          ))}
          <line x1={0} x2={W} y1={base} y2={base} stroke={dark ? "rgba(255,255,255,.25)" : AXIS} />
          {nowX !== null && (
            <g>
              <line x1={nowX} x2={nowX} y1={4} y2={base} stroke={dark ? "#fff" : INK} strokeWidth={1} strokeDasharray="0" opacity={0.6} />
              <text x={nowX - 4} y={14} fontSize={11} fill={dark ? "#fff" : INK} textAnchor="end">
                aujourd&apos;hui
              </text>
            </g>
          )}
          {events.map((e) => {
            const x = xOf(e.startsAt);
            const planned = e.status === "planifie";
            const h = planned ? 14 : Math.max(6, (e.participants / max) * (base - 22));
            const dim = (focusC && focusC !== e.communityId) || (hover && hover.id !== e.id);
            return (
              <g key={e.id} opacity={dim ? 0.18 : 1}>
                <line
                  x1={x}
                  x2={x}
                  y1={base}
                  y2={base - h}
                  stroke={e.color}
                  strokeWidth={hover?.id === e.id ? 4 : 2.5}
                  strokeLinecap="round"
                  strokeDasharray={planned ? "2 3" : undefined}
                />
                {!planned && <circle cx={x} cy={base - h} r={hover?.id === e.id ? 5 : 3.2} fill={e.color} stroke={dark ? "#191919" : "#fff"} strokeWidth={1.5} />}
                <line
                  x1={x}
                  x2={x}
                  y1={base}
                  y2={8}
                  stroke="transparent"
                  strokeWidth={10}
                  onMouseEnter={() => setHover(e)}
                  onMouseLeave={() => setHover(null)}
                  onTouchStart={() => setHover(e)}
                  onClick={() => hrefBase && (window.location.href = hrefBase + e.id)}
                  style={{ cursor: hrefBase ? "pointer" : "default" }}
                />
              </g>
            );
          })}
        </svg>
        {hover && ref.current && (
          <Tooltip
            width={ref.current.clientWidth}
            x={(xOf(hover.startsAt) / W) * ref.current.clientWidth}
            y={((base - (hover.status === "planifie" ? 14 : Math.max(6, (hover.participants / max) * (base - 22)))) / W) * ref.current.clientWidth}
          >
            <p className="max-w-[220px] font-semibold">{hover.title}</p>
            <p className="text-white/70">
              {hover.communityName} · {new Date(hover.startsAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <p>{hover.status === "planifie" ? "À venir" : hover.status === "annule" ? "Annulé" : `${nf(hover.participants)} participants`}</p>
          </Tooltip>
        )}
      </div>
      {legend && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {communities.map((c) => (
            <button
              key={c.id}
              onClick={() => setFocusC(focusC === c.id ? null : c.id)}
              aria-pressed={focusC === c.id}
              className={`flex items-center gap-1.5 text-[12px] transition-opacity ${
                dark ? "text-white/75" : "text-ink-2"
              } ${focusC && focusC !== c.id ? "opacity-40" : ""}`}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
              {c.name}
            </button>
          ))}
          <span className={`flex items-center gap-1.5 text-[12px] ${dark ? "text-white/50" : "text-ink-3"}`}>
            <svg width="10" height="12" aria-hidden><line x1="5" x2="5" y1="0" y2="12" stroke="currentColor" strokeWidth="2" strokeDasharray="2 3" /></svg>
            planifié
          </span>
        </div>
      )}
    </div>
  );
}

/* ───────── Frise des conventions ───────── */

export type ConvBar = {
  id: string;
  reference: string;
  communityName: string;
  color: string;
  startsOn: string;
  endsOn: string;
  deadline: string;
  state: string;
  stateLabel: string;
};

export function ConventionTimeline({ items, from, to }: { items: ConvBar[]; from: string; to: string }) {
  const t0 = Date.parse(from);
  const t1 = Date.parse(to);
  const pos = (d: string) => Math.min(100, Math.max(0, ((Date.parse(d) - t0) / (t1 - t0)) * 100));
  const today = pos(new Date().toISOString().slice(0, 10));
  const years: number[] = [];
  for (let y = new Date(t0).getUTCFullYear() + 1; y <= new Date(t1).getUTCFullYear(); y++) years.push(y);
  const stateColor: Record<string, string> = {
    active: "#4a4a4a",
    a_renouveler: "#fbb315",
    expiree: "#dc3c3d",
    resiliee: "#c2c2c2",
    a_venir: "#8a8a8a",
  };
  return (
    <div className="relative">
      <div className="relative ml-[38%] h-5 text-[11px] text-ink-2 sm:ml-[30%]">
        {years.map((y) => (
          <span key={y} className="absolute -translate-x-1/2" style={{ left: `${pos(`${y}-01-01`)}%` }}>
            {y}
          </span>
        ))}
      </div>
      <ul className="space-y-1.5">
        {items.map((c) => {
          const a = pos(c.startsOn);
          const b = pos(c.endsOn);
          const d = pos(c.deadline);
          return (
            <li key={c.id} className="flex items-center gap-3">
              <a href={`/espace/conventions/${c.id}`} className="w-[38%] min-w-0 shrink-0 hover:underline sm:w-[30%]">
                <span className="flex items-center gap-2 text-[13px]">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: c.color }} />
                  <span className="truncate">{c.communityName}</span>
                </span>
              </a>
              <div className="relative h-6 flex-1">
                {years.map((y) => (
                  <span key={y} className="absolute top-0 h-full w-px bg-grid" style={{ left: `${pos(`${y}-01-01`)}%` }} />
                ))}
                <div
                  className="absolute top-1.5 h-3 rounded-[4px]"
                  style={{ left: `${a}%`, width: `${Math.max(0.8, b - a)}%`, background: stateColor[c.state] ?? "#4a4a4a" }}
                  title={`${c.reference} · ${c.stateLabel} · du ${c.startsOn} au ${c.endsOn}`}
                />
                {c.state !== "resiliee" && d > a && (
                  <div
                    className="absolute top-1.5 h-3 rounded-r-[4px]"
                    style={{
                      left: `${d}%`,
                      width: `${Math.max(0, b - d)}%`,
                      backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,.7) 0 2px, transparent 2px 5px)",
                    }}
                    title={`Préavis à partir du ${c.deadline}`}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="pointer-events-none absolute top-5 bottom-0 ml-[38%] w-[62%] sm:ml-[30%] sm:w-[70%]">
        <div className="absolute top-0 bottom-0 w-px bg-ink" style={{ left: `${today}%` }}>
          <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] text-white">aujourd&apos;hui</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-[#4a4a4a]" />En cours</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-[#fbb315]" />▲ Échéance proche</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-[#dc3c3d]" />■ Expirée</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-[#c2c2c2]" />Résiliée</span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-[#4a4a4a]" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,.7) 0 2px, transparent 2px 5px)" }} />
          Période de préavis
        </span>
      </div>
    </div>
  );
}
