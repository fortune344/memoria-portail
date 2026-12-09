"use client";
import { useEffect, useRef, useState } from "react";
import { renderMarkdown } from "@/lib/markdown";
import { readStream } from "@/components/stream";
import { Dictation } from "@/components/Dictation";

type Msg = { role: "user" | "assistant"; content: string };

export function Assistant({ suggestions }: { suggestions: string[] }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [msgs]);

  async function ask(q: string) {
    if (!q.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q.trim() }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ia/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.slice(-10) }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Erreur");
      await readStream(res.body, (t) => setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: m[m.length - 1].content + t }]));
    } catch (e) {
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: `_${e instanceof Error ? e.message : "Erreur"}_` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[60vh] flex-col">
      {msgs.length === 0 ? (
        <div className="mb-6">
          <p className="mb-3 text-[14px] text-ink-2">Exemples de questions :</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {suggestions.map((s) => (
              <button key={s} onClick={() => ask(s)} className="card px-4 py-3 text-left text-[14px] transition-colors hover:border-ink">
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mb-4 space-y-4">
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[15px] text-white">{m.content}</div>
            ) : (
              <div key={i} className="card max-w-[95%] px-4 py-3">
                <div className="prose-memoria" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) || '<span class="inline-block h-4 w-2 animate-pulse bg-ink"></span>' }} />
              </div>
            ),
          )}
          <div ref={endRef} />
        </div>
      )}
      <form
        onSubmit={(e) => { e.preventDefault(); ask(input); }}
        className="sticky bottom-[76px] mt-auto rounded-2xl border border-line-2 bg-white p-2 shadow-[0_8px_30px_-12px_rgba(0,0,0,.25)] lg:bottom-4"
      >
        <Dictation value={input} onChange={setInput} placeholder="Posez une question sur l'archive… (ou dictez-la)" />
        <div className="mt-1 flex justify-end">
          <button className="btn-primary btn-sm" disabled={busy || !input.trim()}>{busy ? "…" : "Envoyer"}</button>
        </div>
      </form>
    </div>
  );
}
