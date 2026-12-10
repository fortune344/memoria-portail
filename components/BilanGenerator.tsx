"use client";
import { useMemo, useState } from "react";
import { renderMarkdown } from "@/lib/markdown";
import { highlightNumbers } from "@/lib/bilan";
import { readStream } from "@/components/stream";

type Source = "base" | "ia" | "repli";
const AUDIENCES = [
  ["rapport", "Rapport d'activité"],
  ["synthese", "Synthèse 1 page"],
  ["partenaires", "Note aux partenaires"],
] as const;

/**
 * Bilan de la période. Par défaut : le texte rédigé sans IA à partir des chiffres.
 * « Adapter avec l'IA » le réécrit pour un public ; chaque nombre de la réponse est alors
 * comparé aux chiffres de la base (vert : retrouvé ; rouge : à vérifier).
 */
export function BilanGenerator({
  from,
  to,
  communityId,
  scopeName,
  notion,
  baseMarkdown,
  known,
}: {
  from: string;
  to: string;
  communityId?: string;
  scopeName: string;
  notion: boolean;
  baseMarkdown: string;
  known: number[];
}) {
  const [audience, setAudience] = useState<string>("rapport");
  const [text, setText] = useState(baseMarkdown);
  const [source, setSource] = useState<Source>("base");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [notionUrl, setNotionUrl] = useState<string | null>(null);

  async function adapt() {
    setBusy(true);
    setMsg(null);
    const before = { text, source };
    setText("");
    try {
      const res = await fetch("/api/ia/bilan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from, to, communityId, audience }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "La rédaction a échoué. Réessayez.");
      // claude | gemini : rédigé par une IA (chiffres revérifiés) ; repli : texte sans IA.
      const mode = res.headers.get("X-Memoria-AI") === "repli" ? "repli" : "ia";
      await readStream(res.body, (t) => setText((s) => s + t));
      setSource(mode);
    } catch (e) {
      setText(before.text);
      setSource(before.source);
      setMsg(e instanceof Error ? e.message : "La rédaction a échoué. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const rendered = useMemo(() => {
    const html = renderMarkdown(text);
    if (busy || source !== "ia") return { html, bad: 0 };
    return highlightNumbers(html, known);
  }, [text, busy, source, known]);

  function download() {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bilan-${from}-${to}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function toNotion() {
    setSending(true);
    setNotionUrl(null);
    setMsg("Envoi vers Notion…");
    try {
      const res = await fetch("/api/export/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "bilan", title: `Bilan ${scopeName}, du ${from} au ${to}`, markdown: text }),
      });
      const j = await res.json().catch(() => ({}));
      setMsg(res.ok ? "✓ Page créée dans Notion" : (j.error ?? "Envoi impossible."));
      if (res.ok && typeof j.url === "string" && j.url.startsWith("https://")) setNotionUrl(j.url);
    } catch {
      setMsg("Envoi impossible : vérifiez la connexion.");
    } finally {
      setSending(false);
    }
  }

  const badge =
    source === "base"
      ? { cls: "border-line-2 bg-plane text-ink-2", txt: "rédigé sans IA, à partir des chiffres" }
      : source === "repli"
        ? { cls: "border-[#f1d48a] bg-warn-soft text-warn", txt: "▲ rédigé sans IA (assistant non configuré)" }
        : rendered.bad
          ? { cls: "border-[#efb8b3] bg-crit-soft text-crit", txt: `■ rédigé par l'IA · ${rendered.bad} chiffre${rendered.bad > 1 ? "s" : ""} à vérifier` }
          : { cls: "border-[#c2cfee] bg-accent-soft text-accent", txt: "◆ rédigé par l'IA · chiffres vérifiés" };

  return (
    <section className="card print-flow overflow-hidden" aria-labelledby="bilan-titre">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3 print:hidden">
        <h2 id="bilan-titre" className="display text-[19px] leading-tight">Bilan de la période</h2>
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${badge.cls}`}>{busy ? "rédaction en cours…" : badge.txt}</span>
      </div>
      <div className="flex flex-col gap-2 border-b border-line px-5 pb-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Public visé">
          {AUDIENCES.map(([k, v]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={audience === k}
              onClick={() => setAudience(k)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[13.5px] ${audience === k ? "border-ink bg-ink font-semibold text-white" : "border-line-2 bg-white hover:bg-plane"}`}
            >
              {v}
            </button>
          ))}
        </div>
        <button type="button" onClick={adapt} disabled={busy} className="btn-accent btn-sm shrink-0">
          {busy ? "Rédaction…" : "✦ Adapter avec l'IA"}
        </button>
      </div>

      <div className="px-5 py-5 sm:px-8 print:p-0">
        <article
          id="bilan"
          data-known={known.join(",")}
          className="prose-memoria max-w-3xl"
          dangerouslySetInnerHTML={{ __html: rendered.html + (busy ? '<span class="inline-block h-4 w-2 animate-pulse bg-ink align-middle"></span>' : "") }}
        />
        {source === "ia" && !busy && (
          <p className="mt-3 max-w-3xl text-[12.5px] text-ink-3 print:hidden">
            <span className="font-semibold text-good">● vert</span> : chiffre retrouvé dans la base ·{" "}
            <span className="font-semibold text-crit">● rouge</span> : chiffre absent de la base, à corriger avant diffusion.
          </p>
        )}
        {!busy && (
          <div className="mt-5 flex max-w-3xl flex-wrap items-center gap-2 border-t border-line pt-4 print:hidden">
            <button className="btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(text).then(() => setMsg("✓ Copié"))}>Copier</button>
            <button className="btn-ghost btn-sm" onClick={download}>Markdown</button>
            <button className="btn-ghost btn-sm" onClick={() => window.print()}>Imprimer / PDF</button>
            {notion && (
              <button
                className="btn-ghost btn-sm"
                onClick={toNotion}
                disabled={sending || rendered.bad > 0}
                title={rendered.bad > 0 ? "Corrigez d'abord les chiffres en rouge" : undefined}
              >
                {sending ? "Envoi…" : "Envoyer vers Notion"}
              </button>
            )}
            {source !== "base" && (
              <button
                className="btn-ghost btn-sm"
                onClick={() => {
                  setText(baseMarkdown);
                  setSource("base");
                }}
              >
                Revenir au texte sans IA
              </button>
            )}
            {msg && (
              <span role="status" className="text-[13px] text-ink-2">
                {msg}
                {notionUrl && (
                  <>
                    {" · "}
                    <a href={notionUrl} target="_blank" rel="noopener noreferrer" className="underline">Ouvrir la page</a>
                  </>
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
