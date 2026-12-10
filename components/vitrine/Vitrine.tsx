"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Engine, Layout, Mode } from "./engine";
import { drawPoster, type VCommunity, type VEvent } from "./posters";

type Props = {
  events: VEvent[];
  communities: VCommunity[];
  startIndex: number;
  totals: { people: number; youth: number; women: number; done: number; upcoming: number };
};

type Phase = "gate" | "loading" | "running" | "light";

const nf = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

const LAYOUTS: { id: Layout; label: string }[] = [
  { id: "galaxie", label: "Nébuleuse" },
  { id: "total", label: "Total" },
  { id: "jeunes", label: "Jeunesse" },
  { id: "communautes", label: "Par communauté" },
];

type NetInfo = { effectiveType?: string; saveData?: boolean };

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function Vitrine({ events, communities, startIndex, totals }: Props) {
  const [phase, setPhase] = useState<Phase>("gate");
  const [mode, setMode] = useState<Mode>("spirale");
  const [layout, setLayout] = useState<Layout>("galaxie");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [nearest, setNearest] = useState(startIndex);
  const [built, setBuilt] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [hint, setHint] = useState(true);
  const [unit, setUnit] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);

  const focusEvent = focusId ? events.find((e) => e.id === focusId) ?? null : null;
  const current = events[nearest];

  // Démarrage automatique seulement sur une bonne connexion, sans mode économie de données
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: NetInfo }).connection;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hasWebGL()) {
      setNote("Votre appareil ne prend pas en charge la 3D : voici la version légère.");
      setPhase("light");
      return;
    }
    if (c && c.effectiveType === "4g" && !c.saveData && !reduce) setPhase("loading");
  }, []);

  // Chargement du moteur (three.js n'est téléchargé qu'ici)
  useEffect(() => {
    if (phase !== "loading") return;
    let cancelled = false;
    let eng: Engine | null = null;
    import("./engine")
      .then(({ createEngine }) => {
        if (cancelled || !canvasRef.current || !labelsRef.current) return;
        const compact = window.innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4;
        eng = createEngine({
          canvas: canvasRef.current,
          labels: labelsRef.current,
          scrubHead: () => headRef.current,
          events,
          communities,
          compact,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          startIndex,
          onFocus: setFocusId,
          onNearest: setNearest,
          onPosters: (n) => setBuilt(n),
          onContextLost: () => {
            setNote("La 3D s'est interrompue (mémoire graphique saturée) : voici la version légère.");
            setPhase("light");
          },
        });
        engineRef.current = eng;
        setUnit(eng.particleUnit);
        setPhase("running");
      })
      .catch(() => {
        if (cancelled) return;
        setNote("Impossible de lancer la 3D sur cet appareil : voici la version légère.");
        setPhase("light");
      });
    return () => {
      cancelled = true;
      eng?.dispose();
      engineRef.current = null;
    };
  }, [phase === "loading" || phase === "running"]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "running") return;
    const t = setTimeout(() => setHint(false), 9000);
    return () => clearTimeout(t);
  }, [phase]);

  // Clavier : flèches pour parcourir, Échap pour fermer
  useEffect(() => {
    if (phase !== "running") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input,textarea,select")) return;
      const eng = engineRef.current;
      if (!eng) return;
      if (e.key === "Escape") eng.closeFocus();
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        eng.step(1);
        setMode("spirale");
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        eng.step(-1);
        setMode("spirale");
      }
      if (e.key === "Enter" && (el === document.body || el.tagName === "CANVAS") && events[nearest]) {
        // empêche l'activation du bouton « Fermer » qui reçoit le focus dans la foulée
        e.preventDefault();
        eng.focus(events[nearest].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, nearest, events]);

  const chooseMode = (m: Mode) => {
    setMode(m);
    engineRef.current?.setMode(m);
    setHint(false);
  };
  const chooseLayout = (l: Layout) => {
    setLayout(l);
    setMode("foule");
    engineRef.current?.setLayout(l);
  };

  // Frise de navigation : un trait par événement, une graduation par année
  const ticks = useMemo(() => {
    const max = Math.max(1, events.length - 1);
    const years: { p: number; y: string }[] = [];
    events.forEach((e, i) => {
      if (i === 0 || events[i - 1].year !== e.year) years.push({ p: (i / max) * 100, y: e.year });
    });
    return { max, years };
  }, [events]);

  const scrubAt = useCallback((clientX: number) => {
    const el = scrubRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    engineRef.current?.scrubTo(Math.max(0, Math.min(1, (clientX - r.left) / r.width)));
    setMode("spirale");
  }, []);

  const youthPct = pct(totals.youth, totals.people);
  const caption = {
    galaxie: ["La foule", `Chaque point lumineux est une personne venue à un événement public${unit > 1 ? ` (un point pour ${unit} personnes)` : ""}.`],
    total: [nf(totals.people), `personnes réunies par ${totals.done} événements publics accueillis à l'Institut.`],
    jeunes: [`${youthPct} %`, "des participants ont entre 15 et 35 ans. L'impact jeunesse, mesuré événement par événement."],
    communautes: [`${communities.length} communautés`, "Chaque sphère rassemble le public d'une communauté."],
  }[layout];

  if (phase === "light") return <LightVersion events={events} totals={totals} note={note} onRetry={hasWebGLSafe() ? () => { setNote(null); setPhase("loading"); } : undefined} />;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#07060d] text-white">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none outline-none" aria-label="Spirale 3D des événements publics" tabIndex={0} />
      <div ref={labelsRef} className="vitrine-labels pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-44 bg-gradient-to-b from-[#07060d] via-[#07060d]/75 to-transparent" aria-hidden />

      {/* Barre du haut */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-[#07060d] to-transparent px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Retour au portail Mémoria" className="flex items-center gap-2 text-white/85 hover:text-white">
          <span aria-hidden className="text-[14px]">←</span>
          <Logo sub={false} inverted />
        </Link>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPhase("light")} className="rounded-lg px-3 py-2 text-[13px] text-white/60 hover:text-white">
            Version légère
          </button>
          <Link href="/connexion" className="hidden rounded-lg border border-white/20 px-3 py-2 text-[13px] font-semibold text-white/85 hover:bg-white/10 sm:block">
            Espace de gestion
          </Link>
        </div>
      </header>

      {phase === "gate" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6">
          <div className="max-w-xl text-center">
            <p className="text-[11.5px] font-semibold uppercase tracking-[.16em] text-white/45">Vitrine publique · Institut français du Togo</p>
            <h1 className="serif mt-3 text-[44px] leading-[1.04] sm:text-[64px]">
              {nf(totals.people)} personnes, {totals.done} événements.
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-white/65">
              Remontez le fil du temps à travers les affiches des événements publics, puis regardez la foule se former : un point lumineux par participant.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3">
              <button type="button" onClick={() => setPhase("loading")} className="btn bg-white px-6 py-3 text-[15px] text-[#07060d] hover:bg-white/90">
                Lancer la vitrine 3D
              </button>
              <p className="text-[12px] text-white/45">Environ 140 Ko à télécharger. Sur une connexion lente, préférez la</p>
              <button type="button" onClick={() => setPhase("light")} className="text-[13px] font-semibold text-white/80 underline underline-offset-4 hover:text-white">
                version légère, sans 3D
              </button>
            </div>
          </div>
        </div>
      )}

      {(phase === "loading" || (phase === "running" && built < Math.min(events.length, 12))) && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3" role="status">
          <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-white/80 transition-[width]" style={{ width: `${phase === "loading" ? 15 : 15 + (built / Math.min(events.length, 12)) * 85}%` }} />
          </div>
          <p className="text-[13px] text-white/55">{phase === "loading" ? "Chargement du moteur 3D…" : "Impression des affiches…"}</p>
        </div>
      )}

      {phase === "running" && (
        <>
          {/* Légende du mode foule */}
          {mode === "foule" && (
            <div key={layout} className="rise pointer-events-none absolute left-4 top-16 z-10 max-w-md sm:left-8 sm:top-20">
              <h2 className="serif whitespace-nowrap text-[44px] leading-none sm:text-[76px]">{caption[0]}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/70 sm:text-[17px]">{caption[1]}</p>
            </div>
          )}

          {/* HUD du mode spirale */}
          {mode === "spirale" && current && !focusEvent && (
            <div className="pointer-events-none absolute left-4 top-16 z-10 max-w-[70%] sm:left-8 sm:top-20">
              <p className="text-[12px] font-semibold uppercase tracking-[.18em] text-white/45">{current.monthLabel}</p>
              <p className="mt-1 text-[15px] font-semibold leading-snug text-white/90 sm:text-[17px]">{current.title}</p>
              <p className="text-[13px] text-white/55">
                {current.communityName} · {current.upcoming ? "à venir" : `${nf(current.participants)} participants`}
              </p>
            </div>
          )}

          {hint && mode === "spirale" && !focusEvent && (
            <p className="pointer-events-none absolute inset-x-0 bottom-40 z-10 text-center text-[13px] text-white/60">
              Faites défiler ou glissez pour remonter le temps · touchez une affiche pour l&apos;ouvrir
            </p>
          )}

          {/* Commandes du bas */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#07060d] via-[#07060d]/80 to-transparent px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-10 sm:px-8">
            {mode === "spirale" ? (
              <div
                ref={scrubRef}
                role="slider"
                tabIndex={0}
                aria-label="Position dans le temps"
                aria-valuemin={0}
                aria-valuemax={ticks.max}
                aria-valuenow={nearest}
                aria-valuetext={current ? `${current.dateLabel} — ${current.title}` : undefined}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  scrubAt(e.clientX);
                }}
                onPointerMove={(e) => e.buttons && scrubAt(e.clientX)}
                className="relative mx-auto mb-4 h-10 max-w-4xl cursor-pointer touch-none"
              >
                <div className="absolute inset-x-0 top-0 flex h-6 items-end">
                  {events.map((e, i) => (
                    <span
                      key={e.id}
                      className="absolute bottom-0 w-[2px] rounded-full"
                      style={{ left: `${(i / ticks.max) * 100}%`, height: e.upcoming ? 6 : 8 + Math.min(16, e.participants / 12), background: e.color, opacity: e.upcoming ? 0.45 : 0.85 }}
                    />
                  ))}
                </div>
                {ticks.years.map((y) => (
                  <span key={y.y} className="absolute top-7 -translate-x-0 text-[11px] font-semibold text-white/50" style={{ left: `${y.p}%` }}>
                    {y.y}
                  </span>
                ))}
                <div ref={headRef} className="absolute -top-1 h-8 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,.8)]" />
              </div>
            ) : (
              <div className="mx-auto mb-4 flex max-w-4xl flex-wrap justify-center gap-2">
                {LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={layout === l.id}
                    onClick={() => chooseLayout(l.id)}
                    className="rounded-full border border-white/20 px-3.5 py-1.5 text-[13px] font-semibold text-white/75 hover:bg-white/10 aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-[#07060d]"
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
            <div className="mx-auto flex w-fit rounded-full border border-white/15 bg-white/5 p-1 backdrop-blur" role="group" aria-label="Mode d'affichage">
              {(
                [
                  ["spirale", "Spirale du temps"],
                  ["foule", "La foule"],
                ] as const
              ).map(([m, l]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => chooseMode(m)}
                  className="rounded-full px-4 py-2 text-[14px] font-semibold text-white/70 transition-colors aria-pressed:bg-white aria-pressed:text-[#07060d]"
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {focusEvent && <Panel e={focusEvent} onClose={() => engineRef.current?.closeFocus()} onStep={(d) => engineRef.current?.step(d)} />}
        </>
      )}
    </div>
  );
}

function hasWebGLSafe() {
  return typeof document !== "undefined" && hasWebGL();
}

function Panel({ e, onClose, onStep }: { e: VEvent; onClose: () => void; onStep: (d: 1 | -1) => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus({ preventScroll: true }), [e.id]);
  return (
    <aside
      aria-label={`Événement : ${e.title}`}
      className="absolute inset-x-0 bottom-0 z-30 max-h-[62dvh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-[#0e0c17]/95 backdrop-blur sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-20 sm:max-h-[calc(100dvh-7rem)] sm:w-[380px] sm:rounded-2xl sm:border"
    >
      <div className="h-1.5 rounded-t-2xl" style={{ background: e.color }} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-white/55">
            {e.type} · {e.dateLabel}
          </p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Fermer" className="-m-1 rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <h2 className="mt-2 text-[22px] font-bold leading-tight tracking-tight">{e.title}</h2>
        <p className="mt-1 flex items-center gap-2 text-[14px] text-white/70">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: e.color }} aria-hidden />
          <Link href={`/communautes/${e.communitySlug}`} className="hover:underline">{e.communityName}</Link>
          <span className="text-white/35">·</span>
          {e.venue}
        </p>
        {e.upcoming ? (
          <p className="mt-4 inline-block rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#07060d]">À venir</p>
        ) : (
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {[
              [nf(e.participants), "participants"],
              [`${pct(e.youth, e.participants)} %`, "de jeunes"],
              [`${pct(e.women, e.participants)} %`, "de femmes"],
            ].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-white/[.06] p-3">
                <dt className="sr-only">{l}</dt>
                <dd className="text-[20px] font-bold leading-none">{v}</dd>
                <dd className="mt-1 text-[12px] text-white/55">{l}</dd>
              </div>
            ))}
          </dl>
        )}
        {e.summary && <p className="mt-4 text-[14px] leading-relaxed text-white/75">{e.summary}</p>}
        <div className="mt-5 flex items-center justify-between gap-2">
          <Link href={`/communautes/${e.communitySlug}`} className="btn btn-sm bg-white text-[#07060d] hover:bg-white/90">
            Voir la communauté
          </Link>
          <div className="flex gap-1">
            <button type="button" onClick={() => onStep(-1)} aria-label="Événement précédent" className="rounded-lg border border-white/15 px-3 py-1.5 text-white/75 hover:bg-white/10">←</button>
            <button type="button" onClick={() => onStep(1)} aria-label="Événement suivant" className="rounded-lg border border-white/15 px-3 py-1.5 text-white/75 hover:bg-white/10">→</button>
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Version légère : affiches en vignettes, sans WebGL ni téléchargement supplémentaire. */
function LightVersion({ events, totals, note, onRetry }: { events: VEvent[]; totals: Props["totals"]; note: string | null; onRetry?: () => void }) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<VEvent | null>(null);
  const list = useMemo(() => [...events].reverse(), [events]);
  useEffect(() => {
    let i = 0;
    let raf = 0;
    const acc: Record<string, string> = {};
    const tick = () => {
      const until = performance.now() + 8;
      while (i < list.length && performance.now() < until) {
        const e = list[i++];
        acc[e.id] = drawPoster(e, 200).toDataURL("image/jpeg", 0.82);
      }
      setThumbs({ ...acc });
      if (i < list.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [list]);

  return (
    <div className="min-h-dvh bg-[#07060d] text-white">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#07060d]/90 px-4 py-3 backdrop-blur sm:px-6">
        <Link href="/" aria-label="Retour au portail Mémoria" className="flex items-center gap-2 text-white/85 hover:text-white">
          <span aria-hidden className="text-[14px]">←</span>
          <Logo sub={false} inverted />
        </Link>
        {onRetry && (
          <button type="button" onClick={onRetry} className="rounded-lg border border-white/20 px-3 py-2 text-[13px] font-semibold text-white/85 hover:bg-white/10">
            Lancer la 3D
          </button>
        )}
      </header>
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {note && <p className="mb-4 rounded-xl bg-white/[.06] px-4 py-3 text-[14px] text-white/75">{note}</p>}
        <h1 className="serif mt-4 text-[36px] leading-tight sm:text-[48px]">Les affiches de l&apos;Institut</h1>
        <p className="mt-2 text-[15px] text-white/60">
          {nf(totals.people)} personnes · {totals.done} événements publics · {pct(totals.youth, totals.people)} % de jeunes de 15 à 35 ans
        </p>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {list.map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => setOpen(e)} className="block w-full overflow-hidden rounded-lg bg-white/5 text-left outline-offset-2 hover:ring-2 hover:ring-white/40" aria-label={`${e.title}, ${e.dateLabel}`}>
                {thumbs[e.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbs[e.id]} alt="" className="aspect-[1/1.4] w-full object-cover" />
                ) : (
                  <div className="aspect-[1/1.4] w-full" style={{ background: e.color, opacity: 0.25 }} />
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50" onClick={(ev) => ev.target === ev.currentTarget && setOpen(null)}>
          <Panel e={open} onClose={() => setOpen(null)} onStep={(d) => {
            const i = list.findIndex((x) => x.id === open.id) - d;
            if (list[i]) setOpen(list[i]);
          }} />
        </div>
      )}
    </div>
  );
}
