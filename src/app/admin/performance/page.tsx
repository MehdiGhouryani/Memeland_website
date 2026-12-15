import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { AdminPagination } from "@/components/admin-pagination";
import { getCurrentAdmin } from "@/lib/admin-session";
import { createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery } from "@/lib/admin-list-query";
import { hasAdminPermission } from "@/modules/identity/permissions";
import { listAdminPerformanceRecords } from "@/modules/content/performance-admin-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Performance evidence | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

const PERFORMANCE_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "IN_REVIEW", label: "In review" },
  { value: "APPROVED", label: "Approved · internal" },
  { value: "REVOKED", label: "Revoked" },
] as const;
const PERFORMANCE_STATUSES = PERFORMANCE_STATUS_OPTIONS.map((option) => option.value);

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved · internal",
  REVOKED: "Revoked",
};
const DIRECTION_LABELS: Record<string, string> = {
  LONG: "Long",
  SHORT: "Short",
};

type PageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined): number {
  const raw = firstValue(value);
  if (!raw || !/^\d{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

function formatDate(value: Date | null, locale: "en" | "fa"): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", { dateStyle: "medium", timeZone: "UTC" }).format(value);
}

export default async function AdminPerformancePage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  if (!hasAdminPermission(adminUser.role, "performance", "readPrivate")) notFound();

  const params = await searchParams;
  const page = parsePage(params.page);
  const q = parseAdminSearchQuery(params.q);
  const status = parseAdminQueryValue(params.status, PERFORMANCE_STATUSES);
  const filterQuery = createAdminFilterQuery({ q, status });
  const result = await listAdminPerformanceRecords({ page, pageSize: 20, q, status });

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <header className="admin-performance__intro">
          <div>
            <p className="eyebrow mb-3">{t("PRIVATE EVIDENCE INVENTORY")}</p>
            <h1 className="section-title">{t("Performance records")}</h1>
            <p className="muted mt-3 max-w-3xl text-sm leading-7">
              {t("A restricted inventory of stored records, their review state and supporting evidence. This page does not calculate or display returns.")}
            </p>
          </div>
          <p className="admin-performance__notice">
            {t("Public reporting remains blocked until the methodology, record classes and evidence requirements receive Owner approval.")}
          </p>
        </header>

        <AdminListFilters
          action="/admin/performance"
          ariaLabel="Performance record filters"
          search={{ label: "Search instruments or source reference", value: q, placeholder: "e.g. BTC/USDT or source ID" }}
          fields={[{ name: "status", label: "Workflow status", value: status, options: PERFORMANCE_STATUS_OPTIONS }]}
        />

        {result.items.length === 0 ? (
          <section className="panel p-8 md:p-12" aria-labelledby="performance-empty-title">
            <p className="eyebrow">{t(filterQuery ? "NO MATCHING RECORDS" : "NO STORED RECORDS")}</p>
            <h2 id="performance-empty-title" className="mt-4 text-xl font-semibold">
              {t(filterQuery ? "No records match these filters." : "There are no accessible performance records yet.")}
            </h2>
            <p className="muted mt-3 max-w-2xl text-sm leading-7">
              {t("This inventory is read-only. Record creation, calculations, approvals and public reporting remain separate implementation gates.")}
            </p>
          </section>
        ) : (
          <section className="admin-performance__list" aria-label={t("Performance records")}>
            {result.items.map((record) => (
              <article key={record.id} className="admin-performance__record panel">
                <div className="admin-performance__record-heading">
                  <div className="min-w-0">
                    <p className="eyebrow">{t(DIRECTION_LABELS[record.direction] ?? record.direction)} · {t(record.timeframe)}</p>
                    <h2 className="admin-performance__instrument">{record.instrument}</h2>
                    <p className="muted text-xs">{t("Opened")} {formatDate(record.openedAt, adminLocale)} · {record.closedAt ? t("Closed") + " " + formatDate(record.closedAt, adminLocale) : t("Still open in stored data")}</p>
                  </div>
                  <span className="admin-performance__status">{t(STATUS_LABELS[record.status] ?? record.status)}</span>
                </div>
                <div className="admin-performance__record-meta">
                  <span>{t("Created by")} <strong>{record.createdBy.displayName}</strong></span>
                  <span>{t("Reviewer")} <strong>{record.reviewer?.displayName ?? t("Not assigned")}</strong></span>
                  <span>{t("Method")} <strong>{record.methodologyVersion}</strong></span>
                  <span>{t("Updated")} <strong>{formatDate(record.updatedAt, adminLocale)}</strong></span>
                </div>
                <div className="admin-performance__evidence" aria-label={t("Evidence counts")}>
                  <span>{record._count.sources} {t("source links")}</span>
                  <span>{record._count.observations} {t("observations")}</span>
                  <span>{record._count.revisions} {t("revisions")}</span>
                </div>
                <div className="mt-4 border-t border-[var(--line)] pt-3">
                  <Link
                    href={`/admin/performance/${encodeURIComponent(record.id)}`}
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                    aria-label={t("View evidence details for") + " " + record.instrument}
                  >
                    {t("View evidence details")} <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        <AdminPagination
          page={result.page}
          hasMore={result.hasMore}
          basePath="/admin/performance"
          label="Performance record pagination"
          query={filterQuery}
        />
      </section>
    </main>
  );
}
