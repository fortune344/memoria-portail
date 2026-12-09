import Link from "next/link";

/** Onglets en liens (côté serveur) : chaque onglet a sa propre URL, partageable. */
export function Tabs({ tabs, current }: { tabs: { key: string; label: string; href: string; hint?: string }[]; current: string }) {
  return (
    <nav className="mb-5 flex gap-1 overflow-x-auto border-b border-line" aria-label="Sections">
      {tabs.map((t) => {
        const on = t.key === current;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={on ? "page" : undefined}
            className={`-mb-px flex min-h-[44px] items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[14px] ${
              on ? "border-ink font-semibold text-ink" : "border-transparent text-ink-2 hover:text-ink"
            }`}
          >
            {t.label}
            {t.hint && <span className="text-[12px] font-normal text-ink-3">{t.hint}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
