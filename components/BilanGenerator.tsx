"use client";
import { useState } from "react";
import { renderMarkdown } from "@/lib/markdown";
import { readStream } from "@/components/stream";

export function BilanGenerator({ from, to, communityId, scopeName, notion }: { from: string; to: string; communityId?: string; scopeName: string; notion: boolean }) {
  const [audience, setAudience] = useState("rapport");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setText("");
    setMsg(null);
    try {
      const res = await fetch("/api/ia/bilan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from, to, communityId, audience }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Erreur");
      setMode(res.headers.get("X-Memoria-AI"));
      await readStream(res.body, (t) => setText((s) => s + t));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bilan-${from}-${to}.md`;
    a.click();
  }

  async function toNotion() {
    setMsg("Envoi vers Notion…");
    const res = await fetch("/api/export/notion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "bilan", title: `Bilan ${scopeName} — ${from} au ${to}`, markdown: text }) });
    const j = await res.json();
    setMsg(res.ok ? `✓ Page Notion créée${j.url ? ` : ${j.url}` : ""}` : j.error);
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-line bg-ink p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[.14em] text-white/50">✦ Bilan rédigé par l&apos;IA</p>
          <p className="mt-1 max-w-xl text-[19px] font-semibold leading-snug">Le rapport d&apos;activité de la période, écrit en une minute à partir des chiffres et des comptes rendus.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={audience} onChange={(e) => setAudience(e.target.value)} className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[14px] text-white" aria-label="Type de document">
            <option value="rapport" className="text-ink">Rapport d&apos;activité</option>
            <option value="synthese" className="text-ink">Synthèse 1 page</option>
            <option value="partenaires" className="text-ink">Note aux partenaires</option>
          </select>
          <button onClick={generate} disabled={busy} className="btn bg-white text-ink hover:bg-white/90">{busy ? "Rédaction…" : text ? "Régénérer" : "Rédiger le bilan"}</button>
        </div>
      </div>
      {(text || busy) && (
        <div className="p-5 sm:p-8">
          {mode === "repli" && <p className="mb-4 text-[13px] text-warn-ink">▲ IA non configurée : bilan chiffré automatique (sans rédaction).</p>}
          <article id="bilan" className="prose-memoria mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) + (busy ? '<span class="inline-block h-4 w-2 animate-pulse bg-ink align-middle"></span>' : "") }} />
          {!busy && (
            <div className="mx-auto mt-6 flex max-w-3xl flex-wrap gap-2 border-t border-line pt-4">
              <button className="btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(text).then(() => setMsg("✓ Copié"))}>Copier</button>
              <button className="btn-ghost btn-sm" onClick={download}>Télécharger (.md)</button>
              <button className="btn-ghost btn-sm" onClick={() => window.print()}>Imprimer / PDF</button>
              {notion && <button className="btn-ghost btn-sm" onClick={toNotion}>Envoyer vers Notion</button>}
              {msg && <span className="self-center text-[13px] text-ink-2">{msg}</span>}
            </div>
          )}
        </div>
      )}
      {!text && !busy && msg && <p className="p-5 text-[14px] text-crit-ink">{msg}</p>}
    </section>
  );
}
