import { formatDate } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { hasAdminPermission } from "@/modules/identity/permissions";
import { listAdminAuditEvents } from "@/modules/identity/audit-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Audit log | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{
    q?: string | string[];
    action?: string | string[];
    actorId?: string | string[];
    targetType?: string | string[];
    page?: string | string[];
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

function humanize(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

export default async function AdminAuditPage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  if (!hasAdminPermission(adminUser.role, "audit", "read")) redirect("/admin");

  const params = await searchParams;
  const page = parsePage(params.page);
  const result = await listAdminAuditEvents({
    q: firstValue(params.q),
    action: firstValue(params.action),
    actorId: firstValue(params.actorId),
    targetType: firstValue(params.targetType),
    page,
    pageSize: 25,
  });

  const filters = new URLSearchParams();
  if (result.filters.q) filters.set("q", result.filters.q);
  if (result.filters.action) filters.set("action", result.filters.action);
  if (result.filters.actorId) filters.set("actorId", result.filters.actorId);
  if (result.filters.targetType) filters.set("targetType", result.filters.targetType);

  const pageHref = (nextPage: number) => {
    const next = new URLSearchParams(filters);
    next.set("page", String(nextPage));
    return "/admin/audit?" + next.toString();
  };
  const pageCount = Math.max(1, Math.ceil(result.totalCount / result.pageSize));

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("OWNER ONLY · READ ONLY")}</p>
            <h1 className="section-title">{t("Audit log")}</h1>
            <p className="muted mt-3 max-w-2xl text-sm leading-7">
              {t("A searchable history of administrative and system activity. Entries are read-only and are never edited from this workspace.")}
            </p>
          </div>
          <Link href="/admin" className="text-xs text-[var(--accent)]">{t("← Admin workspace")}</Link>
        </div>

        <div className="panel mb-8 p-5 md:p-6">
          <form method="get" action="/admin/audit" className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_repeat(3,minmax(150px,1fr))_auto] md:items-end">
            <label className="grid gap-2 text-xs">
              <span className="muted">{t("Search events")}</span>
              <input
                type="search"
                name="q"
                minLength={2}
                maxLength={100}
                defaultValue={result.filters.q}
                placeholder={t("Action, target ID, correlation ID or admin")}
                className="min-h-11 w-full rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]"
              />
            </label>
            <label className="grid gap-2 text-xs">
              <span className="muted">{t("Action")}</span>
              <select name="action" defaultValue={result.filters.action} className="min-h-11 rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]">
                <option value="">{t("All actions")}</option>
                {result.options.actions.map((action) => (
                  <option key={action} value={action}>{t(humanize(action))}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-xs">
              <span className="muted">{t("Administrator")}</span>
              <select name="actorId" defaultValue={result.filters.actorId} className="min-h-11 rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]">
                <option value="">{t("All administrators")}</option>
                {result.options.actors.map((actor) => (
                  <option key={actor.id} value={actor.id}>{actor.displayName}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-xs">
              <span className="muted">{t("Target type")}</span>
              <select name="targetType" defaultValue={result.filters.targetType} className="min-h-11 rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]">
                <option value="">{t("All targets")}</option>
                {result.options.targetTypes.map((targetType) => (
                  <option key={targetType} value={targetType}>{t(humanize(targetType))}</option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-3 md:col-span-2 xl:col-span-1">
              <button type="submit" className="min-h-11 flex-1 rounded-full action-primary px-5 text-xs font-bold text-[var(--accent-foreground)]">
                {t("Apply filters")}
              </button>
              <Link href="/admin/audit" className="text-xs text-[var(--muted)] hover:text-[var(--text)]">
                {t("Clear")}
              </Link>
            </div>
          </form>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{t("Activity history")}</h2>
          <p className="muted text-xs">
            {result.totalCount.toLocaleString(adminLocale === "fa" ? "fa-IR" : "en-US")} {t("events")} · {t("Page")} {result.page} {t("of")} {pageCount}
          </p>
        </div>

        {result.items.length === 0 ? (
          <div className="panel p-8 md:p-12">
            <p className="eyebrow">{t("NO MATCHING EVENTS")}</p>
            <h2 className="mt-4 text-xl font-semibold">{t("No activity matches these filters.")}</h2>
            <p className="muted mt-2 text-sm">{t("Try a different search or clear the filters to see the full history.")}</p>
            <Link href="/admin/audit" className="mt-6 inline-flex rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">
              {t("Clear filters")}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {result.items.map((event) => (
              <article key={event.id} className="panel grid gap-4 p-4 md:grid-cols-[minmax(0,1.7fr)_minmax(170px,.8fr)_minmax(170px,.8fr)] md:items-center md:p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{t(humanize(event.action))}</h2>
                    <span className="rounded-full border border-[var(--line)] px-2 py-1 text-[10px] text-[var(--muted)]">
                      {t(event.actorType)}
                    </span>
                  </div>
                  <p className="muted mt-2 break-all text-xs">
                    {event.targetType ? t(humanize(event.targetType)) : t("No target")}
                    {event.targetId ? <><span className="mx-2">·</span><code>{event.targetId}</code></> : null}
                  </p>
                  {event.metadataSummary ? <p className="mt-2 text-xs leading-6 text-[var(--muted)]">{event.metadataSummary}</p> : null}
                  {event.correlationId ? <p className="muted mt-2 break-all font-mono text-[10px]">{t("Trace")}: {event.correlationId}</p> : null}
                </div>
                <div className="min-w-0">
                  <p className="muted text-[10px] uppercase tracking-wider">{t("Performed by")}</p>
                  <p className="mt-1 truncate text-sm">
                    {event.actorType === "SYSTEM"
                      ? t("System")
                      : event.actorType === "ANONYMOUS"
                        ? t("Anonymous")
                        : event.actorName ?? t("Former admin")}
                  </p>
                </div>
                <div className="md:text-right">
                  <p className="muted text-[10px] uppercase tracking-wider">{t("Recorded at (UTC)")}</p>
                  <time className="mt-1 block text-xs tabular-nums" dateTime={event.occurredAt}>
                    {formatDate(adminLocale, event.occurredAt, { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                  <p className="muted mt-1 text-[10px]">{t("Schema")} v{event.schemaVersion}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        {result.totalCount > result.pageSize ? (
          <nav className="mt-8 flex flex-wrap items-center justify-between gap-4" aria-label={t("Audit log pagination")}>
            <span className="muted text-xs">{t("Page")} {result.page} {t("of")} {pageCount}</span>
            <div className="flex items-center gap-3">
              {result.page > 1 ? (
                <Link href={pageHref(result.page - 1)} rel="prev" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]">
                  {t("Previous")}
                </Link>
              ) : null}
              {result.hasMore ? (
                <Link href={pageHref(result.page + 1)} rel="next" className="rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)]">
                  {t("Next")}
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </main>
  );
}
