import type { ReactNode } from "react";

/** Un seul bouton « Exporter » qui regroupe les sorties (CSV, Markdown, Notion…). */
export function ExportMenu({ csvHref, mdHref, extra, label = "Exporter" }: { csvHref?: string; mdHref?: string; extra?: ReactNode; label?: string }) {
  return (
    <details className="group relative">
      <summary className="btn-ghost btn-sm list-none [&::-webkit-details-marker]:hidden" aria-label={label}>
        {label}
        <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="absolute right-0 z-30 mt-1.5 w-64 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgb(0_0_0/.12)]">
        {csvHref && (
          <a href={csvHref} className="block rounded-lg px-3 py-2.5 text-[14px] hover:bg-plane">
            <b className="font-semibold">Tableur (CSV)</b>
            <span className="block text-[12px] text-ink-3">Excel, LibreOffice, import Notion</span>
          </a>
        )}
        {mdHref && (
          <a href={mdHref} className="block rounded-lg px-3 py-2.5 text-[14px] hover:bg-plane">
            <b className="font-semibold">Texte (Markdown)</b>
            <span className="block text-[12px] text-ink-3">À coller dans un document ou une page Notion</span>
          </a>
        )}
        {extra}
      </div>
    </details>
  );
}
