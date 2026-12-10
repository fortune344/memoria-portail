"use client";
import { useEffect, useRef, useState } from "react";

type State = "ouverte" | "pas_encore" | "fermee";
const LABEL: Record<State, string> = { ouverte: "Présence ouverte", pas_encore: "Pas encore ouverte", fermee: "Présence fermée" };

/**
 * Compteur en direct de l'écran Jour J : interroge /api/presence/[id] toutes les 10 secondes
 * (et dès que l'onglet redevient visible), sans recharger la page.
 */
export function LiveCount({ eventId, initialCount, initialState, size = "xl" }: { eventId: string; initialCount: number; initialState: State; size?: "xl" | "md" }) {
  const [count, setCount] = useState(initialCount);
  const [state, setState] = useState<State>(initialState);
  const [stale, setStale] = useState(false);
  const [bump, setBump] = useState(false);
  const last = useRef(initialCount);

  useEffect(() => {
    let alive = true;
    async function tick() {
      try {
        const res = await fetch(`/api/presence/${encodeURIComponent(eventId)}`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const j = (await res.json()) as { count: number; state: State };
        if (!alive) return;
        if (j.count > last.current) {
          setBump(true);
          setTimeout(() => setBump(false), 700);
        }
        last.current = j.count;
        setCount(j.count);
        setState(j.state);
        setStale(false);
      } catch {
        if (alive) setStale(true);
      }
    }
    const t = setInterval(tick, 10_000);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [eventId]);

  const big = size === "xl";
  return (
    <div aria-live="polite" aria-atomic="true">
      <p className={`display tnum leading-none transition-transform duration-300 ${bump ? "scale-110" : ""} ${big ? "text-[clamp(64px,11vw,148px)]" : "text-[44px]"}`}>{count}</p>
      <p className={`mt-1 font-semibold ${big ? "text-[clamp(16px,1.6vw,22px)]" : "text-[14px]"}`}>
        présence{count > 1 ? "s" : ""} comptée{count > 1 ? "s" : ""}
      </p>
      <p className={`mt-2 inline-flex items-center gap-2 text-ink-2 ${big ? "text-[15px]" : "text-[13px]"}`}>
        <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full ${state === "ouverte" ? "animate-pulse bg-good" : state === "fermee" ? "bg-crit" : "bg-warn"}`} />
        {LABEL[state]}
        {stale ? " · connexion perdue, nouvel essai dans 10 s" : " · mis à jour toutes les 10 s"}
      </p>
    </div>
  );
}
