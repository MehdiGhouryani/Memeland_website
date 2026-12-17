import { formatDate } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { AdminPagination } from "@/components/admin-pagination";
import { getCurrentAdmin } from "@/lib/admin-session";
import { ADMIN_CONTENT_STATUSES, ADMIN_CONTENT_SORTS, ADMIN_CONTENT_SORT_OPTIONS, createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery, parseAdminIdentifierQuery, ADMIN_CONTENT_STATUS_OPTIONS, ADMIN_CALL_VISIBILITIES, ADMIN_CALL_VISIBILITY_OPTIONS, ADMIN_PUBLIC_CALL_VISIBILITIES, ADMIN_PUBLIC_CALL_VISIBILITY_OPTIONS } from "@/lib/admin-list-query";
import { listAdminContentAuthorOptions } from "@/modules/content/admin-list-options-service";
import { listAdminCalls, listCallOpportunities, telegramIntake } from "@/modules/content/call-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Calls & Setups | MemeLand Admin",
  robots: { index: false, follow: false },
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
  PUBLISHED: "Issued",
  ARCHIVED: "Archived",
};

type PageProps = { searchParams: Promise<{ page?: string | string[]; status?: string | string[]; visibility?: string | string[]; q?: string | string[]; authorId?: string | string[]; projectId?: string | string[]; sort?: string | string[] }> };

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export default async function AdminCallsPage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const query = await searchParams;
  const page = parsePage(query.page);
  const status = parseAdminQueryValue(query.status, ADMIN_CONTENT_STATUSES);
  const allowedVisibility = adminUser.role === "OWNER" ? ADMIN_CALL_VISIBILITIES : ADMIN_PUBLIC_CALL_VISIBILITIES;
  const visibility = parseAdminQueryValue(query.visibility, allowedVisibility);
  const q = parseAdminSearchQuery(query.q);
  const sort = parseAdminQueryValue(query.sort, ADMIN_CONTENT_SORTS) ?? "updated-desc";
  const authorId = adminUser.role === "OWNER" ? parseAdminIdentifierQuery(query.authorId) : undefined;
  const projectId = parseAdminIdentifierQuery(query.projectId);
  const [authorOptions, callOpportunities] = await Promise.all([
    adminUser.role === "OWNER" ? listAdminContentAuthorOptions() : Promise.resolve([]),
    listCallOpportunities(),
  ]);
  const projectOptions = callOpportunities.map((opportunity) => ({
    value: opportunity.projectId,
    label: opportunity.symbol ? opportunity.name + " (" + opportunity.symbol + ")" : opportunity.name,
  }));
  const filterQuery = createAdminFilterQuery({ status, visibility, q, authorId, projectId, sort });
  const filterActive = Boolean(status || visibility || q || authorId || projectId);
  const submissions = await telegramIntake();
  const result = await listAdminCalls({ page, pageSize: 20, status, visibility, q, authorId, projectId, sort });

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("SETUP MANAGEMENT")}</p>
            <h1 className="section-title">{t("Calls & Setups")}</h1>
            <p className="muted mt-3 text-sm">{t("Each setup is a separate, timestamped trading record linked to a token project.")}</p>
          </div>
          <Link href="/admin/calls/new" className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)]">{t("NEW CALL / SETUP")}</Link>
        </div>
        {submissions.length > 0 && <details className="panel mb-6 p-4">
          <summary className="cursor-pointer">{locale === "fa" ? "ارسال‌های ناتمام تلگرام" : "Unfinished Telegram submissions"} ({submissions.length})</summary>
          {submissions.map((item) => <Link key={item.id} href={"/admin/calls/new?submission=" + item.id}
            className="block border-b border-[var(--line)] py-3 text-sm"><bdi>{item.title || item.thesis.slice(0, 80) || item.id}</bdi> ↗</Link>)}
        </details>}
        <AdminListFilters
          action="/admin/calls"
          ariaLabel="Call filters"
          search={{ label: "Search", value: q, placeholder: "Title, slug or thesis" }}
          fields={[
            { name: "status", label: "Status", value: status, options: ADMIN_CONTENT_STATUS_OPTIONS },
            { name: "visibility", label: "Audience", value: visibility, options: adminUser.role === "OWNER" ? ADMIN_CALL_VISIBILITY_OPTIONS : ADMIN_PUBLIC_CALL_VISIBILITY_OPTIONS },
            { name: "projectId", label: "Project", value: projectId, options: projectOptions },
            { name: "sort", label: "Sort", value: sort, options: ADMIN_CONTENT_SORT_OPTIONS },
            ...(adminUser.role === "OWNER" ? [{ name: "authorId", label: "Author", value: authorId, options: authorOptions }] : []),
          ]}
        />

        {result.items.length === 0 ? (
          <div className="panel p-8 md:p-12">
            <p className="eyebrow">{t(filterActive ? "NO MATCHING CALLS" : "NO CALLS YET")}</p>
            <h2 className="mt-5 text-2xl">{t(filterActive ? "No calls match these filters." : "Create the first setup from a verified token project.")}</h2>
            <p className="muted mt-3 max-w-2xl text-sm leading-7">{t(filterActive ? "Adjust the selected filters or clear them to see the full Call list." : "A call has its own entry plan, target levels, invalidation, horizon and audience. Publishing is gated by independent OWNER review.")}</p>
            {filterActive ? (
              <Link href="/admin/calls" className="mt-6 inline-flex rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("CLEAR FILTERS")}</Link>
            ) : (
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/admin/calls/new" className="button-primary">{t("CREATE CALL DRAFT ↗")}</Link>
                <Link href="/admin/projects" className="button-secondary">{t("MANAGE PROJECTS")}</Link>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
            <div className="hidden grid-cols-[minmax(0,1.8fr)_100px_130px_120px_100px] gap-4 border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4 text-[10px] tracking-wider text-[var(--muted)] md:grid">
              <span>{t("CALL / PROJECT")}</span><span>{t("SETUP")}</span><span>{t("STATUS")}</span><span>{t("VISIBILITY")}</span><span>{t("UPDATED")}</span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {result.items.map((call) => (
                <Link key={call.id} href={`/admin/calls/${call.id}`} className="grid gap-3 px-5 py-5 transition-colors admin-directory-row md:grid-cols-[minmax(0,1.8fr)_100px_130px_120px_100px] md:items-center md:gap-4 md:px-6">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{call.title}</p>
                    <p className="muted mt-1 truncate text-xs">{call.opportunity.symbol ?? call.opportunity.name} · {call.opportunity.chainId ?? t("Chain pending")} · {t(call.deliveryType === "COMMUNITY_CALL" ? "Community call" : "Personal analysis")} · {t("quote")}: {call.quoteSymbol}</p>
                  </div>
                  <span className="text-xs">#{call.setupNumber} · {t(call.horizon === "SHORT_TERM" ? "Short-term" : "Mid-term")}</span>
                  <span className="w-fit rounded-full border border-[var(--line)] px-3 py-1 text-[10px]">{t(statusLabel[call.status] ?? call.status)}</span>
                  <span className="muted text-xs">{t(call.visibility === "ALPHA_PLUS" ? "Alpha Plus" : "Public")}</span>
                  <time className="muted text-xs" dateTime={call.updatedAt}>{formatDate(locale, call.updatedAt)}</time>
                </Link>
              ))}
            </div>
          </div>
        )}
        <AdminPagination page={page} hasMore={result.hasMore} basePath="/admin/calls" label="Call pagination" query={filterQuery} />
        <div className="mt-10"><Link href="/admin/projects" className="text-xs text-[var(--accent)]">{t("← PROJECTS")}</Link></div>
      </section>
    </main>
  );
}
