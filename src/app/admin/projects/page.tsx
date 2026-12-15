import { formatDate } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { getCurrentAdmin } from "@/lib/admin-session";
import { ADMIN_CONTENT_LOCALES, ADMIN_CONTENT_STATUSES, ADMIN_CONTENT_SORTS, ADMIN_CONTENT_SORT_OPTIONS, createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery, parseAdminIdentifierQuery, ADMIN_CONTENT_STATUS_OPTIONS, ADMIN_CONTENT_LOCALE_OPTIONS } from "@/lib/admin-list-query";
import { listAdminContentAuthorOptions } from "@/modules/content/admin-list-options-service";
import { listAdminProjects } from "@/modules/content/project-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Projects | MemeLand Admin",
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

export default async function AdminProjectsPage({ searchParams }: PageProps) {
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
  const pageSize = 20;
  const result = await listAdminProjects({ page, pageSize, status, locale, q, authorId, sort });
  function projectPageHref(nextPage: number): string {
    const params = new URLSearchParams(filterQuery);
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    const suffix = params.toString();
    return suffix ? `/admin/projects?${suffix}` : "/admin/projects";
  }

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("PROJECT WORKSPACE")}</p>
            <h1 className="section-title">{t("Projects")}</h1>
            <p className="muted mt-3 text-sm">{t("Manage project profiles, supporting research, independent review and approved coverage.")}</p>
          </div>
          <Link href="/admin/projects/new" className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)]">{t("NEW PROJECT")}</Link>
        </div>
        <AdminListFilters
          action="/admin/projects"
          ariaLabel="Project filters"
          search={{ label: "Search", value: q, placeholder: "Name, slug or summary" }}
          fields={[
            { name: "status", label: "Status", value: status, options: ADMIN_CONTENT_STATUS_OPTIONS },
            { name: "locale", label: "Language", value: locale, options: ADMIN_CONTENT_LOCALE_OPTIONS },
            { name: "sort", label: "Sort", value: sort, options: ADMIN_CONTENT_SORT_OPTIONS },
            ...(adminUser.role === "OWNER" ? [{ name: "authorId", label: "Author", value: authorId, options: authorOptions }] : []),
          ]}
        />

        {result.items.length === 0 ? (
          filterActive ? (
            <div className="panel p-8"><p className="eyebrow">{t("NO MATCHING PROJECTS")}</p><p className="muted mt-3 text-sm">{t("Adjust the selected filters or clear them to see the full list.")}</p><Link href="/admin/projects" className="mt-5 inline-flex rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("CLEAR FILTERS")}</Link></div>
          ) : (
          page === 1 ? (
            <div className="panel p-8 md:p-12">
              <p className="eyebrow">{t("NO PROJECTS YET")}</p>
              <h2 className="mt-5 text-2xl">{t("Start with a project draft.")}</h2>
              <p className="muted mt-3 max-w-xl text-sm leading-7">{t("Create a project profile and research thesis, document material risks, attach source evidence, and submit it for independent OWNER review.")}</p>
              <Link href="/admin/projects/new" className="mt-7 inline-flex rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)]">{t("CREATE FIRST PROJECT")}</Link>
            </div>
          ) : (
            <div className="panel p-7">
              <p className="eyebrow">{t("END OF RESULTS")}</p>
              <p className="muted mt-3 text-sm">{t("There are no projects on this page.")}</p>
            </div>
          )
        )) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
            <div className="hidden grid-cols-[minmax(0,1.8fr)_130px_160px_120px] gap-4 border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4 text-[10px] tracking-wider text-[var(--muted)] md:grid">
              <span>{t("PROJECT")}</span><span>{t("STATUS")}</span><span>{t("AUTHOR")}</span><span>{t("UPDATED")}</span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {result.items.map((project) => (
                <Link key={project.id} href={`/admin/projects/${project.id}`} className="grid gap-3 px-5 py-5 transition-colors admin-directory-row md:grid-cols-[minmax(0,1.8fr)_130px_160px_120px] md:items-center md:gap-4 md:px-6">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{project.name}</p>
                    <p className="muted mt-1 truncate text-xs">/projects/{project.slug} · {project.locale.toUpperCase()}</p>
                    <p className="muted mt-1 truncate text-[10px]">{project.opportunityType === "TOKEN" ? `${project.symbol ?? t("Token")} · ${project.chainId ?? t("Chain not set")} · ${project.contractAddress ?? t("Address not set")}` : t(project.opportunityType.replaceAll("_", " "))}</p>
                  </div>
                  <span className="w-fit rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wide">{t(statusLabel[project.status] ?? project.status)}</span>
                  <span className="muted text-xs">{project.author.displayName}</span>
                  <time className="muted text-xs" dateTime={project.updatedAt}>{formatDate(adminLocale, project.updatedAt)} UTC</time>
                </Link>
              ))}
            </div>
          </div>
        )}
        {result.items.length > 0 || page > 1 ? (
          <nav className="mt-8 flex flex-wrap items-center justify-between gap-4" aria-label={t("Project pagination")}>
            <p className="muted text-xs">{t("Page")} {page} · {result.items.length} {t("shown")}</p>
            <div className="flex items-center gap-3">
              {page > 1 ? (
                <Link href={projectPageHref(page - 1)} rel="prev" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]">{t("PREVIOUS")}</Link>
              ) : null}
              {result.hasMore ? (
                <Link href={projectPageHref(page + 1)} rel="next" className="rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)]">{t("NEXT")}</Link>
              ) : null}
            </div>
          </nav>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">{t("← Articles")}</Link>
        </div>
      </section>
    </main>
  );
}
