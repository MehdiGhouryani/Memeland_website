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
import { listAdminProjectUpdates, listAdminProjectUpdateOpportunities } from "@/modules/content/project-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project updates | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ page?: string | string[]; status?: string | string[]; locale?: string | string[]; q?: string | string[]; authorId?: string | string[]; projectId?: string | string[]; sort?: string | string[] }> };

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export default async function AdminProjectUpdatesPage({ searchParams }: PageProps) {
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
  const projectId = parseAdminIdentifierQuery(query.projectId);
  const [authorOptions, projectOptions] = await Promise.all([
    adminUser.role === "OWNER" ? listAdminContentAuthorOptions() : Promise.resolve([]),
    listAdminProjectUpdateOpportunities(),
  ]);
  const filterQuery = createAdminFilterQuery({ status, locale, q, authorId, projectId, sort });
  const filterActive = Boolean(status || locale || q || authorId || projectId);
  const result = await listAdminProjectUpdates({ page, pageSize: 20, status, locale, q, authorId, projectId, sort });

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("EDITORIAL HISTORY")}</p>
            <h1 className="section-title">{t("Project updates")}</h1>
            <p className="muted mt-3 max-w-xl text-sm leading-7">
              {t("Review the dated updates attached to project profiles. Each update keeps its own evidence, review status and publication history.")}
            </p>
          </div>
          <Link href="/admin/projects" className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">
            {t("OPEN PROJECTS")}
          </Link>
        </div>
        <AdminListFilters
          action="/admin/project-updates"
          ariaLabel="Update filters"
          search={{ label: "Search", value: q, placeholder: "Update title" }}
          fields={[
            { name: "status", label: "Status", value: status, options: ADMIN_CONTENT_STATUS_OPTIONS },
            { name: "locale", label: "Language", value: locale, options: ADMIN_CONTENT_LOCALE_OPTIONS },
            { name: "projectId", label: "Project", value: projectId, options: projectOptions },
            { name: "sort", label: "Sort", value: sort, options: ADMIN_CONTENT_SORT_OPTIONS },
            ...(adminUser.role === "OWNER" ? [{ name: "authorId", label: "Author", value: authorId, options: authorOptions }] : []),
          ]}
        />

{result.items.length === 0 ? (
          <div className="panel p-8 md:p-12">
            <p className="eyebrow">{t(filterActive ? "NO MATCHING UPDATES" : page === 1 ? "NO PROJECT UPDATES" : "END OF RESULTS")}</p>
            <h2 className="mt-5 text-2xl">{t(filterActive ? "No updates match these filters." : page === 1 ? "Updates start from a project." : "No updates on this page.")}</h2>
            <p className="muted mt-3 max-w-xl text-sm leading-7">
              {t(filterActive
                ? "Adjust the selected filters or clear them to see the full update list."
                : page === 1
                  ? "Open a project and create an update there. This keeps every change connected to its project history."
                  : "Return to the previous page or choose a project to continue.")}
            </p>
            <Link href={filterActive ? "/admin/project-updates" : page === 1 ? "/admin/projects" : "/admin/project-updates?page=" + (page - 1)} className="mt-7 inline-flex rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)]">
              {t(filterActive ? "CLEAR FILTERS" : page === 1 ? "VIEW PROJECTS" : "PREVIOUS PAGE")}
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
            <div className="hidden grid-cols-[minmax(0,1.8fr)_130px_160px_120px] gap-4 border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4 text-[10px] tracking-wider text-[var(--muted)] md:grid">
              <span>{t("UPDATE")}</span><span>{t("STATUS")}</span><span>{t("AUTHOR")}</span><span>{t("UPDATED")}</span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {result.items.map((update) => (
                <Link
                  key={update.id}
                  href={`/admin/project-updates/${update.id}`}
                  className="grid gap-3 px-5 py-5 transition-colors admin-directory-row md:grid-cols-[minmax(0,1.8fr)_130px_160px_120px] md:items-center md:gap-4 md:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{update.title}</p>
                    <p className="muted mt-1 truncate text-xs">
                      {update.project?.name ?? t("Project")} · {update.locale.toUpperCase()} · {update.revisionCount} {t("revisions")}
                    </p>
                  </div>
                  <span className="w-fit rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wide">
                    {t(statusLabel[update.status] ?? update.status)}
                  </span>
                  <span className="muted text-xs">{update.author.displayName}</span>
                  <time className="muted text-xs" dateTime={update.updatedAt}>
                    {formatDate(adminLocale, update.updatedAt)}
                  </time>
                </Link>
              ))}
            </div>
          </div>
        )}
        <AdminPagination page={page} hasMore={result.hasMore} basePath="/admin/project-updates" label="Project update pagination" query={filterQuery} />
      </section>
    </main>
  );
}
