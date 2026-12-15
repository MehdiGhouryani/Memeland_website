import Link from "next/link";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";

type Props = {
  page: number;
  hasMore: boolean;
  basePath: string;
  label: string;
  query?: string;
};

export async function AdminPagination({ page, hasMore, basePath, label, query = "" }: Props) {
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (page === 1 && !hasMore) return null;

  function pageHref(nextPage: number): string {
    const params = new URLSearchParams(query);
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    const suffix = params.toString();
    return suffix ? `${basePath}?${suffix}` : basePath;
  }

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-between gap-4" aria-label={t(label)}>
      <span className="muted text-xs">{t("Page")} {page}</span>
      <div className="flex items-center gap-3">
        {page > 1 ? (
          <Link
            href={pageHref(page - 1)}
            rel="prev"
            className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]"
          >
            {t("Previous")}
          </Link>
        ) : null}
        {hasMore ? (
          <Link
            href={pageHref(page + 1)}
            rel="next"
            className="rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)]"
          >
            {t("Next")}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
