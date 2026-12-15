import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminWorkspaceOverview } from "@/modules/identity/admin-overview-service";
import { hasAdminPermission } from "@/modules/identity/permissions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin workspace | MemeLand",
  robots: { index: false, follow: false },
};

const ADMIN_INBOX_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
};

const WORKSPACE_STATUSES = [
  ["Draft", "DRAFT"],
  ["Review", "IN_REVIEW"],
  ["Approved", "APPROVED"],
  ["Published", "PUBLISHED"],
  ["Archived", "ARCHIVED"],
] as const;

function formatInboxDate(value: string, locale: "en" | "fa"): string {
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

function formatAge(days: number, locale: "en" | "fa"): string {
  if (locale === "fa") return days === 0 ? "امروز" : `${new Intl.NumberFormat("fa-IR").format(days)} روز پیش`;
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return days + " days ago";
}

export default async function AdminHomePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);

  const overview = await getAdminWorkspaceOverview();
  const activeQueues = overview.queues.filter(
    (queue) => queue.key !== "recent-activity" && queue.totalCount > 0,
  );
  const canReadPerformance = hasAdminPermission(adminUser.role, "performance", "readPrivate");

  return (
    <main className="min-h-screen">
      <section className="container admin-dashboard">
        <header className="admin-dashboard__intro">
          <div>
            <p className="eyebrow">{t("EDITORIAL WORKSPACE")}</p>
            <h1 className="display max-w-3xl">{t("Welcome")}, {adminUser.displayName}.</h1>
            <p className="muted mt-3 max-w-2xl text-sm leading-7">
              {t("Article and project publishing, with independent review and a traceable record of changes.")}
            </p>
            <p className="muted mt-3 text-xs">
              {t(overview.scope === "workspace" ? "Workspace-wide content totals." : "Counts include content assigned to your account.")}
            </p>
          </div>
          <nav className="admin-dashboard__actions" aria-label={t("Create content")}>
            <Link href="/admin/articles/new" className="admin-dashboard__action admin-dashboard__action--primary">
              {t("New research draft")} <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/admin/projects/new" className="admin-dashboard__action">
              {t("New project draft")} <span aria-hidden="true">↗</span>
            </Link>
            {canReadPerformance ? (
              <Link href="/admin/performance" className="admin-dashboard__action">
                {t("Private evidence ledger")} <span aria-hidden="true">↗</span>
              </Link>
            ) : null}
          </nav>
        </header>

        <section className="admin-dashboard__section" aria-labelledby="admin-work-queue-title">
          <div className="admin-dashboard__heading">
            <div>
              <p className="eyebrow">{t("NEXT ACTIONS")}</p>
              <h2 id="admin-work-queue-title">{t(adminUser.role === "OWNER" ? "Operations inbox" : "Your work")}</h2>
              <p className="muted">
                {t(adminUser.role === "OWNER"
                  ? "Review and publication work stays separate from content totals."
                  : "Only records authored by your account appear in these queues.")}
              </p>
            </div>
            <span className="muted text-xs">{t("Priority queues · up to eight records each")}</span>
          </div>

          {activeQueues.length > 0 ? (
            <div className={"admin-dashboard__queue-grid" + (activeQueues.length === 1 ? " admin-dashboard__queue-grid--single" : "")}>
              {activeQueues.map((queue) => (
                <section key={queue.key} className="admin-queue panel">
                  <div className="admin-queue__heading">
                    <div className="min-w-0">
                      <h3>{t(queue.label)}</h3>
                      <p className="muted">{t(queue.description)}</p>
                    </div>
                    <span className="admin-queue__count">{queue.totalCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}</span>
                  </div>
                  {queue.items.length > 0 ? (
                    <ul className="admin-queue__items">
                      {queue.items.map((item) => (
                        <li key={item.key}>
                          <Link href={item.href} aria-label={t("Open") + " " + t(item.kind) + ": " + item.title} className="admin-queue__item">
                            <span className="admin-queue__item-title">{item.title}</span>
                            <span className="muted text-xs">
                              {t(item.kind) + (item.locale ? " · " + item.locale.toUpperCase() : "") + " · " + t(ADMIN_INBOX_STATUS_LABELS[item.status] ?? item.status)}
                            </span>
                            <span className="muted text-xs">{item.authorName} · {formatInboxDate(item.activityAt, locale)}</span>
                            <span className={item.ageDays >= 7 && ["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                              ? "admin-queue__age admin-queue__age--attention"
                              : "admin-queue__age"}>
                              {["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                                ? t("Waiting ") + formatAge(item.ageDays, locale)
                                : t("Updated ") + formatAge(item.ageDays, locale)}
                              {item.ageDays >= 7 && ["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                                ? t(" · Needs attention")
                                : ""}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="admin-queue__empty">{t("No records are available in the current preview.")}</p>
                  )}
                  <p className="muted text-xs">{t(queue.orderingNote)}</p>
                  {queue.totalCount > queue.items.length ? (
                    <p className="muted text-xs">{t("Showing {count} of {total} records.").replace("{count}", String(queue.items.length)).replace("{total}", queue.totalCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US"))}</p>
                  ) : null}
                </section>
              ))}
            </div>
          ) : (
            <div className="admin-dashboard__caught-up panel">
              <strong>{t("Everything is up to date.")}</strong>
              <p className="muted">{t("There are no submitted items waiting in your current work queues.")}</p>
            </div>
          )}
        </section>

        <section className="admin-dashboard__section" aria-labelledby="admin-status-title">
          <div className="admin-dashboard__heading">
            <div>
              <p className="eyebrow">{t("AT A GLANCE")}</p>
              <h2 id="admin-status-title">{t("Content status")}</h2>
            </div>
            <span className="muted text-xs">{t("Across visible content records")}</span>
          </div>
          <div className="admin-status-grid">
            {[
              ["Drafts", overview.totals.DRAFT],
              ["In review", overview.totals.IN_REVIEW],
              ["Approved", overview.totals.APPROVED],
              ["Published", overview.totals.PUBLISHED],
            ].map(([label, count]) => (
              <div key={label} className="admin-status panel">
                <p className="muted">{t(String(label))}</p>
                <p className="admin-status__value">{count}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-dashboard__section" aria-labelledby="admin-workspaces-title">
          <div className="admin-dashboard__heading">
            <div>
              <p className="eyebrow">{t("CONTENT OPERATIONS")}</p>
              <h2 id="admin-workspaces-title">{t("Workspaces")}</h2>
            </div>
            <span className="muted text-xs">{t("Open a list or jump to a status")}</span>
          </div>
          <div className="admin-workspace-list panel">
            {overview.sections.map((section) => (
              <div key={section.key} className="admin-workspace-row">
                <div className="admin-workspace-row__title">
                  <h3>{t(section.label)}</h3>
                  <span className="muted">{section.total.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} {t("records")}</span>
                </div>
                <div className="admin-workspace-row__statuses">
                  {WORKSPACE_STATUSES.map(([label, status]) => (
                    <Link key={status} href={section.href + "?status=" + status}
                      className="admin-workspace-status">
                      <span>{t(label)}</span>
                      <strong>{section.statuses[status]}</strong>
                      <span className="sr-only">{t(section.label)}</span>
                    </Link>
                  ))}
                </div>
                <Link href={section.href} className="admin-workspace-row__open">{t("Open")} <span aria-hidden="true">↗</span></Link>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
