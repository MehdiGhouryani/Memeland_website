import { formatUtcDateTime } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { getAdminProjectUpdate } from "@/modules/content/project-service";
import { ProjectWorkflowActions } from "@/modules/content/project-workflow-actions";
import { AdminReviewFeedback } from "@/components/admin-review-feedback";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project update review | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function AdminProjectUpdatePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { translationId } = await params;
  let update;
  try {
    update = await getAdminProjectUpdate(translationId);
  } catch {
    notFound();
  }
  const canEdit = update.status === "DRAFT" && (adminUser.role === "OWNER" || adminUser.id === update.author.id);

  return (
    <main className="min-h-screen">
      <section className="container py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link href={update.project ? `/admin/projects/${update.project.id}` : "/admin/projects"} className="text-xs text-[var(--accent)]">{t("← PROJECT")}</Link>
          <Link href={`/admin/project-updates/${update.id}/preview`} className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("PREVIEW PUBLIC PAGE")}</Link>
          {canEdit ? <Link href={`/admin/project-updates/${update.id}/edit`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("EDIT DRAFT")}</Link> : null}
        </div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(update.status.replaceAll("_", " "))}</span>
            <p className="eyebrow mb-3 mt-7">{t("PROJECT UPDATE")}</p>
            <h1 className="section-title">{update.title}</h1>
            <div className="mt-6 flex flex-wrap gap-5 border-y border-[var(--line)] py-4 text-xs text-[var(--muted)]">
              <span>{t("Author")}: {update.author.displayName}</span>
              <span>{t("Reviewer")}: {update.reviewer?.displayName ?? t("Not reviewed")}</span>
              <span>{update.revisions.length} {t("recent revisions shown")}</span>
            </div>
            {["DRAFT", "IN_REVIEW"].includes(update.status)
              ? <AdminReviewFeedback feedback={update.latestReviewFeedback} />
              : null}
            <RichTextRenderer document={update.body} className="article-copy mt-10 space-y-6 text-sm leading-8" />
            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <h2 className="text-sm font-semibold">{t("Evidence attached to this update")}</h2>
              {update.sources.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {update.sources.map((source) => (
                    <li key={source.id} className="rounded-lg border border-[var(--line)] p-4">
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[var(--accent)] hover:underline">
                        {source.title} ↗
                      </a>
                      {source.publisher ? <p className="muted mt-1 text-xs">{source.publisher}</p> : null}
                      {source.publishedAt ? <time className="muted mt-1 block text-xs" dateTime={source.publishedAt.toISOString()}>{source.publishedAt.toLocaleDateString(adminLocale === "fa" ? "fa-IR" : "en")}</time> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-[var(--warning)]">{t("No update-specific sources attached. This update cannot be submitted, approved or published until evidence is added.")}</p>
              )}
            </section>
            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <h2 className="text-sm font-semibold">{t("Revision history")}</h2>
              <ol className="mt-4 space-y-3">
                {update.revisions.map((revision) => (
                  <li key={revision.revisionNumber} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--line)] p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{t("Revision")} {revision.revisionNumber}</p>
                      <p className="muted mt-1">{t("Editor")} {revision.editorId}</p>
                      <time className="muted mt-1 block" dateTime={revision.createdAt}>{formatUtcDateTime(revision.createdAt, adminLocale)}</time>
                    </div>
                    <Link
                      href={`/admin/project-updates/${update.id}/revisions/${revision.revisionNumber}`}
                      className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold hover:border-[var(--accent)]"
                    >
                      {t("COMPARE ↗")}
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <aside className="space-y-5">
            <ProjectWorkflowActions contentId={update.id} contentType="project-update" status={update.status} authorId={update.author.id} actorId={adminUser.id} role={adminUser.role} />
            <div className="panel space-y-3 p-5 text-xs">
              <p className="eyebrow">{t("EDITORIAL TIMELINE")}</p>
              <p className="muted">{t("Submitted")}: {update.submittedAt ? new Date(update.submittedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Approved")}: {update.approvedAt ? new Date(update.approvedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Published")}: {update.publishedAt ? new Date(update.publishedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Archived")}: {update.archivedAt ? new Date(update.archivedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
