"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export type NavItem = { href: string; label: string; icon: string; adminOnly?: boolean; mobile?: boolean };

const ICON_PATHS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  people: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21c0-3.3 3.6-6 8-6s8 2.7 8 6",
  calendar: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4",
  seal: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  log: "M5 4h14v16H5zM9 8h6M9 12h6M9 16h3",
  key: "M15 7a4 4 0 1 1-3.9 5H4v3h3v2h3v-2l1.1-1A4 4 0 0 1 15 7z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

export function Icon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON_PATHS[name] ?? ICON_PATHS.more} />
    </svg>
  );
}

function isActive(pathname: string, href: string) {
  return href === "/espace" ? pathname === "/espace" : pathname.startsWith(href);
}

export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Navigation principale">
      {items.map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors ${
              active ? "bg-ink text-white" : "text-ink-2 hover:bg-white hover:text-ink"
            }`}
          >
            <Icon name={it.icon} />
            <span className="flex-1">{it.label}</span>
            {it.adminOnly && (
              <span className={`text-[10px] font-semibold uppercase tracking-wider ${active ? "text-white/60" : "text-ink-3"}`}>admin</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Barre d'onglets mobile (mobile-first) + feuille « Plus ». */
export function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const main = items.filter((i) => i.mobile).slice(0, 4);
  const rest = items.filter((i) => !main.includes(i));
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setOpen(false)}>
          <div
            className="absolute inset-x-2 bottom-[76px] rounded-2xl border border-line bg-white p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {rest.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] ${isActive(pathname, it.href) ? "bg-plane font-semibold" : ""}`}
              >
                <Icon name={it.icon} />
                {it.label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        {main.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${active ? "text-ink font-semibold" : "text-ink-3"}`}
            >
              <Icon name={it.icon} className="h-5 w-5" />
              {it.label.split(" ")[0]}
            </Link>
          );
        })}
        <button
          onClick={() => setOpen((v) => !v)}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${open ? "text-ink font-semibold" : "text-ink-3"}`}
          aria-expanded={open}
        >
          <Icon name="more" className="h-5 w-5" />
          Plus
        </button>
      </nav>
    </>
  );
}
