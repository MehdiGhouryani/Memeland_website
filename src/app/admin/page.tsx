import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminWorkspaceOverview } from "@/modules/identity/admin-overview-service";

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

function formatInboxDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatAge(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  return days + " days ago";
}

export default async function AdminHomePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");

  const overview = await getAdminWorkspaceOverview();

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <p className="eyebrow mb-4">EDITORIAL WORKSPACE · OPERATIONS</p>
        <h1 className="display max-w-3xl">Welcome, {adminUser.displayName}.</h1>
        <p className="muted mt-5 max-w-xl text-sm leading-7">
          Manage research, opportunities, updates and calls through a controlled review process. Published pages only receive content after independent review and approval.
        </p>
        <p className="muted mt-7 text-xs">{overview.scope === "workspace" ? "Workspace-wide content totals." : "Counts include content assigned to your account."}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Drafts", overview.totals.DRAFT],
            ["In review", overview.totals.IN_REVIEW],
            ["Approved", overview.totals.APPROVED],
            ["Published", overview.totals.PUBLISHED],
            ["Archived", overview.totals.ARCHIVED],
          ].map(([label, count]) => (
            <div key={label} className="panel p-5">
              <p className="muted text-xs">{label}</p>
              <p className="display mt-2 text-3xl tabular-nums">{count}</p>
            </div>
          ))}
        </div>
        <section className="mt-10" aria-labelledby="admin-work-queue-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="admin-work-queue-title" className="text-lg font-semibold">
                {adminUser.role === "OWNER" ? "Operations inbox" : "Your work"}
              </h2>
              <p className="muted mt-1 text-xs">
                {adminUser.role === "OWNER"
                  ? "Review and publication work stays separate from content totals."
                  : "Only records authored by your account appear in these queues."}
              </p>
            </div>
            <span className="muted text-xs">Bounded queues · maximum eight records each</span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {overview.queues.map((queue) => (
              <section key={queue.key} className="panel flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{queue.label}</h3>
                    <p className="muted mt-1 text-xs leading-6">{queue.description}</p>
                  </div>
                  <span className="display text-2xl tabular-nums">{queue.totalCount.toLocaleString("en-US")}</span>
                </div>
                {queue.items.length > 0 ? (
                  <ul className="divide-y divide-[var(--line)]">
                    {queue.items.map((item) => (
                      <li key={item.key}>
                        <Link
                          href={item.href}
                          aria-label={"Open " + item.kind + ": " + item.title}
                          className="flex flex-col gap-1 py-3 transition-colors hover:text-[var(--accent)]"
                        >
                          <span className="font-medium">{item.title}</span>
                          <span className="muted text-xs">
                            {item.kind + (item.locale ? " · " + item.locale.toUpperCase() : "") + " · " + (ADMIN_INBOX_STATUS_LABELS[item.status] ?? item.status)}
                          </span>
                          <span className="muted text-xs">
                            {item.authorName} · {formatInboxDate(item.activityAt)}
                          </span>
                          <span className={item.ageDays >= 7 && ["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                            ? "text-xs font-semibold text-[var(--danger)]"
                            : "muted text-xs"}>
                            {["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                              ? "Waiting " + formatAge(item.ageDays)
                              : "Updated " + formatAge(item.ageDays)}
                            {item.ageDays >= 7 && ["independent-review", "ready-to-publish", "submitted-work"].includes(queue.key)
                              ? " · Needs attention"
                              : ""}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted rounded-lg border border-dashed border-[var(--line)] px-4 py-6 text-sm">
                    {queue.totalCount === 0 ? "Nothing needs attention in this queue." : "No records are available in the current preview."}
                  </p>
                )}
                <p className="muted mt-auto text-xs">{queue.orderingNote}</p>
                {queue.totalCount > queue.items.length ? (
                  <p className="muted text-xs">Showing {queue.items.length} of {queue.totalCount.toLocaleString("en-US")} records.</p>
                ) : null}
              </section>
            ))}
          </div>
        </section>
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-lg font-semibold">Content workspaces</h2>
            <span className="muted text-xs">Select a workspace to continue</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {overview.sections.map((section) => (
              <section key={section.key} className="panel flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{section.label}</h3>
                    <p className="muted mt-1 text-xs">{section.total} records</p>
                  </div>
                  <Link href={section.href} className="text-xs font-semibold text-[var(--accent)]">OPEN WORKSPACE ↗</Link>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-[var(--line)] pt-3 text-xs sm:grid-cols-3">
                  {([
                    ["Draft", "DRAFT", section.statuses.DRAFT],
                    ["In review", "IN_REVIEW", section.statuses.IN_REVIEW],
                    ["Approved", "APPROVED", section.statuses.APPROVED],
                    ["Published", "PUBLISHED", section.statuses.PUBLISHED],
                    ["Archived", "ARCHIVED", section.statuses.ARCHIVED],
                  ] as const).map(([label, status, count]) => (
                    <Link
                      key={status}
                      href={`${section.href}?status=${status}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-[var(--muted)] transition-colors hover:bg-white/[.04] hover:text-[var(--text)]"
                    >
                      <span>{label}</span>
                      <strong className="tabular-nums text-[var(--text)]">{count}</strong>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
        {adminUser.role === "OWNER" ? (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">Owner controls</h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/admin/members" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]">MEMBERS & ALPHA PLUS</Link>
              <Link href="/admin/articles/categories" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]">ARTICLE CATEGORIES</Link>
              <Link href="/admin/audit" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold hover:border-[var(--accent)]">AUDIT LOG</Link>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}
