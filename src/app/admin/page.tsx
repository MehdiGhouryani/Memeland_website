import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminWorkspaceOverview } from "@/modules/identity/admin-overview-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin workspace | MemeLand",
  robots: { index: false, follow: false },
};

export default async function AdminHomePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");

  const overview = await getAdminWorkspaceOverview();

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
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
        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-lg font-semibold">Content workspaces</h2>
            <span className="muted text-xs">Select a workspace to continue</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {overview.sections.map((section) => (
              <Link key={section.key} href={section.href} className="panel flex flex-col gap-4 p-5 transition-colors hover:border-[var(--accent-strong)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{section.label}</h3>
                    <p className="muted mt-1 text-xs">{section.total} records</p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--accent)]">OPEN ↗</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] pt-3 text-xs">
                  <span className="muted">Draft <strong className="ml-1 text-[var(--text)]">{section.statuses.DRAFT}</strong></span>
                  <span className="muted">Review <strong className="ml-1 text-[var(--text)]">{section.statuses.IN_REVIEW}</strong></span>
                  <span className="muted">Published <strong className="ml-1 text-[var(--text)]">{section.statuses.PUBLISHED}</strong></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
