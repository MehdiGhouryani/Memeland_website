import Link from "next/link";

type Props = {
  page: number;
  hasMore: boolean;
  basePath: string;
  label: string;
};

export function AdminPagination({ page, hasMore, basePath, label }: Props) {
  if (page === 1 && !hasMore) return null;

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-between gap-4" aria-label={label}>
      <span className="muted text-xs">Page {page}</span>
      <div className="flex items-center gap-3">
        {page > 1 ? (
          <Link
            href={page === 2 ? basePath : `${basePath}?page=${page - 1}`}
            rel="prev"
            className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]"
          >
            Previous
          </Link>
        ) : null}
        {hasMore ? (
          <Link
            href={`${basePath}?page=${page + 1}`}
            rel="next"
            className="rounded-full bg-[var(--accent)] px-5 py-3 text-xs font-bold text-[#0b1713]"
          >
            Next
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
