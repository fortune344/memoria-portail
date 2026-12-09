"use client";
import { useEffect, useRef, useState } from "react";

/* Dictée vocale (Web Speech API, français). Tout reste dans le navigateur ; repli : saisie clavier. */

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

export function Dictation({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const recRef = useRef<Rec | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => recRef.current?.stop();
  }, []);

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finalText = "";
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else inter += r[0].transcript;
      }
      if (finalText) onChange((valueRef.current ? valueRef.current.trimEnd() + " " : "") + finalText.trim());
      setInterim(inter);
    };
    rec.onerror = (e) => setErr(e.error === "not-allowed" ? "Micro refusé par le navigateur." : "Dictée interrompue.");
    rec.onend = () => {
      setListening(false);
      setInterim("");
    };
    setErr(null);
    rec.start();
    recRef.current = rec;
    setListening(true);
  }

  return (
    <div>
      <div className="relative">
        <textarea
          value={value + (interim ? (value ? " " : "") + interim : "")}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          placeholder={placeholder}
          className="field pr-14"
          aria-label="Notes"
        />
        {supported && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={listening}
            title={listening ? "Arrêter la dictée" : "Dicter"}
            className={`absolute right-2.5 bottom-2.5 grid h-10 w-10 place-items-center rounded-full transition-colors ${
              listening ? "bg-crit text-white" : "bg-ink text-white hover:bg-black"
            }`}
          >
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-crit/40" />}
            <svg viewBox="0 0 24 24" className="relative h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
        )}
      </div>
      <p className="mt-1 text-[12px] text-ink-3">
        {listening ? "● Écoute en cours… parlez naturellement." : supported ? "Appuyez sur le micro pour dicter." : "Dictée vocale indisponible sur ce navigateur : saisissez vos notes."}
        {err && <span className="ml-2 text-crit-ink">{err}</span>}
      </p>
    </div>
  );
}
