import Link from "next/link";

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pages">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="btn-ghost btn-sm">
          ← Précédente
        </Link>
      )}
      {nums.map((p, i) => (
        <span key={p} className="contents">
          {i > 0 && p - nums[i - 1] > 1 && <span className="px-1 text-ink-3">…</span>}
          <Link
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={`grid h-[36px] min-w-[36px] place-items-center rounded-lg px-2 text-[13px] font-semibold ${
              p === page ? "bg-ink text-white" : "border border-line-2 bg-white text-ink-2 hover:text-ink"
            }`}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link href={hrefFor(page + 1)} className="btn-ghost btn-sm">
          Suivante →
        </Link>
      )}
    </nav>
  );
}
