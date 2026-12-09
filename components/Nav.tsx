"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type NavItem = { href: string; label: string; short?: string; icon: string; badge?: number };
export type NavGroup = { label?: string; items: NavItem[] };

const ICON_PATHS: Record<string, string> = {
  today: "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h3v3H8z",
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  people: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21c0-3.3 3.6-6 8-6s8 2.7 8 6",
  calendar: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4",
  seal: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  log: "M5 4h14v16H5zM9 8h6M9 12h6M9 16h3",
  key: "M15 7a4 4 0 1 1-3.9 5H4v3h3v2h3v-2l1.1-1A4 4 0 0 1 15 7z",
  plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-3.3 3.6-6 8-6s8 2.7 8 6",
  out: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
};

export function Icon({ name, className = "h-[17px] w-[17px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON_PATHS[name] ?? ICON_PATHS.more} />
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/espace" ? pathname === "/espace" : pathname === href || pathname.startsWith(`${href}/`);
}

function Count({ n }: { n?: number }) {
  if (!n) return null;
  return (
    <span className="ml-auto rounded-full bg-crit-soft px-1.5 text-[11px] font-bold text-crit tnum" aria-label={`${n} à traiter`}>
      {n}
    </span>
  );
}

/** Colonne de navigation (ordinateur) : groupes Aujourd'hui / Registre / Pilotage / Administration. */
export function SideNav({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col" aria-label="Navigation principale">
      {groups.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-0.5">
          {g.label && <p className="kicker px-2.5 pt-4 pb-1 !text-[10.5px]">{g.label}</p>}
          {g.items.map((it) => {
            const active = isActive(pathname, it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 text-[14px] transition-colors ${
                  active ? "bg-white font-semibold text-ink shadow-[0_1px_0_rgb(0_0_0/.05)]" : "text-ink-2 hover:bg-white/70 hover:text-ink"
                }`}
              >
                <Icon name={it.icon} className={`h-[17px] w-[17px] ${active ? "" : "opacity-70"}`} />
                <span>{it.label}</span>
                <Count n={it.badge} />
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Barre du bas (mobile) : 4 entrées + « Plus » qui ouvre le reste. */
export function BottomNav({ items, more }: { items: NavItem[]; more: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const moreActive = more.some((m) => isActive(pathname, m.href));
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setOpen(false)}>
          <div
            className="absolute inset-x-2 bottom-[calc(72px+env(safe-area-inset-bottom))] rounded-2xl border border-line bg-white p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="menu"
          >
            {more.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                role="menuitem"
                className={`flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-[15px] ${isActive(pathname, it.href) ? "bg-plane font-semibold" : ""}`}
              >
                <Icon name={it.icon} className="h-5 w-5" />
                {it.label}
                <Count n={it.badge} />
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        {items.slice(0, 4).map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] ${active ? "font-semibold text-ink" : "text-ink-3"}`}
            >
              <Icon name={it.icon} className="h-5 w-5" />
              {it.short ?? it.label}
              {!!it.badge && <span className="absolute top-1.5 left-1/2 ml-2 h-2 w-2 rounded-full bg-crit" aria-label={`${it.badge} à traiter`} />}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] ${open || moreActive ? "font-semibold text-ink" : "text-ink-3"}`}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <Icon name="more" className="h-5 w-5" />
          Plus
        </button>
      </nav>
    </>
  );
}
