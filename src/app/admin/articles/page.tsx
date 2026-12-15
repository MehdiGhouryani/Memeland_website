import { formatDate } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { AdminPagination } from "@/components/admin-pagination";
import { getCurrentAdmin } from "@/lib/admin-session";
import { ADMIN_CONTENT_LOCALES, ADMIN_CONTENT_STATUSES, ADMIN_CONTENT_SORTS, ADMIN_CONTENT_SORT_OPTIONS, createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery, parseAdminIdentifierQuery, ADMIN_CONTENT_STATUS_OPTIONS, ADMIN_CONTENT_LOCALE_OPTIONS } from "@/lib/admin-list-query";
import { listAdminContentAuthorOptions } from "@/modules/content/admin-list-options-service";
import { listAdminArticles } from "@/modules/content/article-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Articles | MemeLand Admin",
  robots: { index: false, follow: false },
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

type PageProps = { searchParams: Promise<{ page?: string | string[]; status?: string | string[]; locale?: string | string[]; q?: string | string[]; authorId?: string | string[]; sort?: string | string[] }> };

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export default async function AdminArticlesPage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);

  const query = await searchParams;
  const page = parsePage(query.page);
  const status = parseAdminQueryValue(query.status, ADMIN_CONTENT_STATUSES);
  const locale = parseAdminQueryValue(query.locale, ADMIN_CONTENT_LOCALES);
  const q = parseAdminSearchQuery(query.q);
  const sort = parseAdminQueryValue(query.sort, ADMIN_CONTENT_SORTS) ?? "updated-desc";
  const authorId = adminUser.role === "OWNER" ? parseAdminIdentifierQuery(query.authorId) : undefined;
  const authorOptions = adminUser.role === "OWNER" ? await listAdminContentAuthorOptions() : [];
  const filterQuery = createAdminFilterQuery({ status, locale, q, authorId, sort });
  const filterActive = Boolean(status || locale || q || authorId);
  const result = await listAdminArticles({ page, pageSize: 20, status, locale, q, authorId, sort });

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("EDITORIAL WORKSPACE")}</p>
            <h1 className="section-title">{t("Articles")}</h1>
            <p className="muted mt-3 text-sm">{t("Private drafts, review queue and published research.")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {adminUser.role === "OWNER" ? (
              <Link href="/admin/articles/categories" className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("MANAGE CATEGORIES")}</Link>
            ) : null}
            <Link href="/admin/articles/new" className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)]">{t("NEW ARTICLE")}</Link>
          </div>
        </div>
        <AdminListFilters
          action="/admin/articles"
          ariaLabel="Article filters"
          search={{ label: "Search", value: q, placeholder: "Title, slug or summary" }}
          fields={[
            { name: "status", label: "Status", value: status, options: ADMIN_CONTENT_STATUS_OPTIONS },
            { name: "locale", label: "Language", value: locale, options: ADMIN_CONTENT_LOCALE_OPTIONS },
            { name: "sort", label: "Sort", value: sort, options: ADMIN_CONTENT_SORT_OPTIONS },
            ...(adminUser.role === "OWNER" ? [{ name: "authorId", label: "Author", value: authorId, options: authorOptions }] : []),
          ]}
        />

{result.items.length === 0 ? (
          <div className="panel p-8 md:p-12">
            <p className="eyebrow">{t(filterActive ? "NO MATCHING ARTICLES" : "NO ARTICLES YET")}</p>
            <h2 className="mt-5 text-2xl">{t(filterActive ? "No articles match these filters." : "Start with a research draft.")}</h2>
            <p className="muted mt-3 max-w-xl text-sm leading-7">{t(filterActive ? "Adjust the selected filters or clear them to see the full article list." : "Create a private draft, add evidence, and submit it for an independent review before publication.")}</p>
            {filterActive ? <Link href="/admin/articles" className="mt-7 inline-flex rounded-full border border-[var(--line-strong)] px-6 py-3 text-xs font-semibold">{t("CLEAR FILTERS")}</Link> : <Link href="/admin/articles/new" className="mt-7 inline-flex rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)]">{t("CREATE FIRST DRAFT")}</Link>}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
            <div className="hidden grid-cols-[minmax(0,1.8fr)_130px_160px_120px] gap-4 border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4 text-[10px] tracking-wider text-[var(--muted)] md:grid">
              <span>{t("ARTICLE")}</span><span>{t("STATUS")}</span><span>{t("AUTHOR")}</span><span>{t("UPDATED")}</span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {result.items.map((article) => (
                <Link
                  key={article.id}
                  href={`/admin/articles/${article.id}`}
                  className="grid gap-3 px-5 py-5 transition-colors admin-directory-row md:grid-cols-[minmax(0,1.8fr)_130px_160px_120px] md:items-center md:gap-4 md:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{article.title}</p>
                    <p className="muted mt-1 truncate text-xs">/{article.slug} · {article.locale.toUpperCase()}</p>
                  </div>
                  <span className="w-fit rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wide">{t(statusLabel[article.status] ?? article.status)}</span>
                  <span className="muted text-xs">{article.author.displayName}</span>
                  <time className="muted text-xs" dateTime={article.updatedAt}>
                    {formatDate(adminLocale, article.updatedAt)}
                  </time>
                </Link>
              ))}
            </div>
          </div>
        )}
        <AdminPagination page={page} hasMore={result.hasMore} basePath="/admin/articles" label="Article pagination" query={filterQuery} />
      </section>
    </main>
  );
}
