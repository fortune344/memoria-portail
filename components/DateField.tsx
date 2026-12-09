"use client";
import { useId, useState } from "react";
import { formatFrDate, parseFrDateTime } from "@/lib/dates";

/**
 * Saisie d'une date au format jj/mm/aaaa, quelle que soit la langue du navigateur.
 * Le formulaire reçoit, sous `name`, la date ISO (aaaa-mm-jj) dans un champ caché.
 * Contrôlé (value + onChange en ISO) ou non contrôlé (defaultValue en ISO).
 */
export function DateField({
  name,
  label,
  defaultValue,
  value,
  onChange,
  required,
  className = "",
  compact = false,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (iso: string) => void;
  required?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const id = useId();
  const toText = (iso?: string | null) => (iso ? formatFrDate(new Date(`${iso.slice(0, 10)}T00:00:00Z`)) : "");
  const [text, setText] = useState(toText(value ?? defaultValue));
  const [lastValue, setLastValue] = useState(value);
  const [touched, setTouched] = useState(false);

  // Valeur fournie de l'extérieur (pré-remplissage par l'IA) : on la reflète.
  if (value !== undefined && value !== lastValue) {
    setLastValue(value);
    setText(toText(value));
  }

  const parsed = parseFrDateTime(text);
  const iso = parsed ? parsed.toISOString().slice(0, 10) : "";
  const invalid = touched && ((text !== "" && !parsed) || (required && text === ""));

  function handle(raw: string) {
    // Insère les barres obliques au fil de la frappe : 09122026 → 09/12/2026
    const digits = raw.replace(/[^\d/]/g, "");
    const auto = /^\d{3,8}$/.test(digits) ? digits.replace(/^(\d{2})(\d{0,2})(\d{0,4}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join("/")) : digits;
    setText(auto.slice(0, 10));
    const p = parseFrDateTime(auto);
    if (onChange) onChange(p ? p.toISOString().slice(0, 10) : "");
  }

  return (
    <div className={className}>
      <label className="label" htmlFor={id}>
        {label}
        {required && " *"}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="jj/mm/aaaa"
        value={text}
        required={required}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-err` : undefined}
        onChange={(e) => handle(e.target.value)}
        onBlur={() => setTouched(true)}
        className={`field tnum ${compact ? "py-1.5" : ""}`}
      />
      <input type="hidden" name={name} value={iso} />
      {invalid && (
        <p id={`${id}-err`} className="mt-1 text-[12px] text-crit">
          {text === "" ? "Date obligatoire." : "Date invalide : écrivez-la au format jj/mm/aaaa."}
        </p>
      )}
    </div>
  );
}

/** Saisie d'une heure au format 24 h (hh:mm), transmise telle quelle sous `name`. */
export function TimeField({
  name,
  label,
  defaultValue,
  required,
  className = "",
}: {
  name: string;
  label: string;
  defaultValue?: string;
  required?: boolean;
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState(defaultValue ?? "");
  const [touched, setTouched] = useState(false);
  const m = text.match(/^(\d{1,2})[:h](\d{2})$/);
  const ok = m && Number(m[1]) < 24 && Number(m[2]) < 60;
  const normalized = ok ? `${m![1].padStart(2, "0")}:${m![2]}` : "";
  const invalid = touched && ((text !== "" && !ok) || (required && text === ""));
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>
        {label}
        {required && " *"}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="hh:mm"
        value={text}
        required={required}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\dh:]/g, "");
          setText(/^\d{3,4}$/.test(raw) ? `${raw.slice(0, raw.length - 2)}:${raw.slice(-2)}` : raw.slice(0, 5));
        }}
        onBlur={() => setTouched(true)}
        className="field tnum"
      />
      <input type="hidden" name={name} value={normalized} />
      {invalid && <p className="mt-1 text-[12px] text-crit">Heure invalide : écrivez-la au format hh:mm (24 h).</p>}
    </div>
  );
}
