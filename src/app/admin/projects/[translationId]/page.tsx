import { formatUtcDateTime } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminProjectUpdates, getAdminProject } from "@/modules/content/project-service";
import { ProjectWorkflowActions } from "@/modules/content/project-workflow-actions";
import { AdminReviewFeedback } from "@/components/admin-review-feedback";
import { CreateContentTranslationButton } from "@/modules/content/create-translation-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project review | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

function disclosureLines(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export default async function AdminProjectDetailPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { translationId } = await params;
  let project;
  try {
    project = await getAdminProject(translationId);
  } catch {
    notFound();
  }
  const [updates] = await Promise.all([
    listAdminProjectUpdates({ projectId: project.projectId, locale: project.locale, page: 1, pageSize: 30 }),
  ]);
  const canEdit = project.status === "DRAFT" &&
    (adminUser.role === "OWNER" || adminUser.id === project.author.id);
  const risks = disclosureLines(project.risks);
  const catalysts = disclosureLines(project.catalysts);

  return (
    <main className="min-h-screen">
      <section className="container py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link href="/admin/projects" className="text-xs text-[var(--accent)]">{t("← PROJECTS")}</Link>
          <div className="flex flex-wrap gap-3">
            {project.status === "DRAFT" ? <Link href={`/admin/projects/${project.id}/preview`} className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("PREVIEW PUBLIC PAGE")}</Link> : null}
            {project.status === "PUBLISHED" && project.opportunity.opportunityType === "TOKEN" && project.projectStatus !== "ARCHIVED" ? (
              <Link href={`/admin/calls/new?opportunityId=${encodeURIComponent(project.projectId)}`} className="rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)]">{t("CREATE CALL / SETUP")}</Link>
            ) : null}
            {project.status !== "ARCHIVED" && project.projectStatus !== "ARCHIVED" ? (
              <Link href={`/admin/projects/${project.id}/updates/new`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("NEW UPDATE")}</Link>
            ) : null}
            {canEdit ? <Link href={`/admin/projects/${project.id}/edit`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("EDIT DRAFT")}</Link> : null}
          </div>
        </div>
        <section className="panel mb-8 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">{t("LANGUAGE VERSIONS")}</p>
              <p className="muted mt-2 text-xs">{t("Each locale has its own draft, revision history and independent review status. Project identity remains shared.")}</p>
            </div>
            {project.status === "PUBLISHED" ? (
              <CreateContentTranslationButton contentType="project" translationId={project.id} sourceLocale={project.locale} existingLocales={project.translations.map((translation) => translation.locale)} />
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {project.translations.map((translation) => (
              <Link key={translation.id} href={`/admin/projects/${translation.id}`} aria-current={translation.id === project.id ? "page" : undefined} className="rounded-full border border-[var(--line)] px-4 py-2 text-[10px] font-semibold">
                {translation.locale.toUpperCase()} · {translation.status.replaceAll("_", " ")}{translation.id === project.id ? " · CURRENT" : ""}
              </Link>
            ))}
          </div>
        </section>
        {project.status === "DRAFT" && project.translations.some((translation) => translation.locale !== project.locale && translation.status === "PUBLISHED") ? (
          <p className="mb-6 rounded-lg border border-[var(--line)] p-4 text-xs leading-6">{t("Translation draft template: the source-language text was copied as a starting point. Translate the name, summary, thesis, risks, catalysts and SEO fields before submitting it for independent review. Token and protocol identity is shared across locales.")}</p>
        ) : null}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-7 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(project.status.replaceAll("_", " "))}</span>
              <span className="muted text-xs">{project.locale.toUpperCase()} · {project.slug} · {t(project.projectStatus)}</span>
            </div>
            <p className="eyebrow mb-3">{t("PROJECT PROFILE")}</p>
            <h1 className="section-title">{project.name}</h1>
            <p className="muted mt-5 text-sm leading-7">{project.summary}</p>
            <div className="mt-8 flex flex-wrap gap-5 border-y border-[var(--line)] py-4 text-xs text-[var(--muted)]">
              <span>{t("Author")}: {project.author.displayName}</span>
              <span>{t("Reviewer")}: {project.reviewer?.displayName ?? t("Not reviewed")}</span>
              <span>{project.revisions.length} {t("recent revisions shown")}</span>
            </div>
            {["DRAFT", "IN_REVIEW"].includes(project.status)
              ? <AdminReviewFeedback feedback={project.latestReviewFeedback} />
              : null}
            <section className="panel mt-8 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="eyebrow">{t("PROJECT IDENTITY")}</p>
                <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(project.opportunity.opportunityType.replaceAll("_", " "))}</span>
              </div>
              {project.opportunity.opportunityType === "TOKEN" ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div><p className="muted text-[10px]">{t("TICKER")}</p><p className="mt-1 font-semibold">{project.opportunity.symbol ?? "—"}</p></div>
                  <div><p className="muted text-[10px]">{t("CHAIN")}</p><p className="mt-1 font-semibold">{project.opportunity.chainId ?? "—"}</p></div>
                  <div><p className="muted text-[10px]">{t("CONTRACT / MINT")}</p><code className="mt-1 block break-all text-xs">{project.opportunity.contractAddress ?? "—"}</code></div>
                </div>
              ) : (
                <p className="muted mt-4 text-sm">{t("This profile is not classified as a token.")}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-4 border-t border-[var(--line)] pt-4 text-xs">
                {project.opportunity.websiteUrl ? <a href={project.opportunity.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{t("Official website ↗")}</a> : null}
                {project.opportunity.dexUrl ? <a href={project.opportunity.dexUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{t("DEX page ↗")}</a> : null}
                {project.opportunity.twitterUrl ? <a href={project.opportunity.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{t("X / Twitter ↗")}</a> : null}
                {project.opportunity.telegramUrl ? <a href={project.opportunity.telegramUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{t("Telegram ↗")}</a> : null}
                {!project.opportunity.websiteUrl && !project.opportunity.dexUrl && !project.opportunity.twitterUrl && !project.opportunity.telegramUrl ? <span className="muted">{t("No official links recorded.")}</span> : null}
              </div>
              <p className="muted mt-4 text-[10px]">{t("Identity changes are locked after a profile is published.")}</p>
            </section>
            <section className="mt-9">
              <h2 className="text-sm font-semibold">{t("Project thesis")}</h2>
              <p className="muted mt-3 whitespace-pre-wrap text-sm leading-7">{project.thesis}</p>
            </section>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <section className="panel p-6">
                <h2 className="text-sm font-semibold">{t("Material risks")}</h2>
                <ul className="muted mt-4 list-disc space-y-2 pl-5 text-sm leading-6">
                  {risks.map((risk, index) => <li key={index}>{risk}</li>)}
                </ul>
              </section>
              <section className="panel p-6">
                <h2 className="text-sm font-semibold">{t("Potential catalysts")}</h2>
                {catalysts.length > 0 ? (
                  <ul className="muted mt-4 list-disc space-y-2 pl-5 text-sm leading-6">
                    {catalysts.map((item, index) => <li key={index}>{item}</li>)}
                  </ul>
                ) : <p className="muted mt-4 text-sm">{t("No catalysts recorded.")}</p>}
              </section>
            </div>
            {project.sources.length > 0 ? (
              <section className="mt-10 border-t border-[var(--line)] pt-6">
                <h2 className="text-sm font-semibold">{t("Linked sources")}</h2>
                <ul className="mt-4 space-y-3">
                  {project.sources.map((source) => (
                    <li key={source.id}>
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent)] hover:underline">{source.title}</a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{t("Project update history")}</h2>
                {updates.items.length > 0 ? <span className="muted text-xs">{updates.items.length} {t("update(s)")}</span> : null}
              </div>
              {updates.items.length === 0 ? (
                <p className="muted mt-4 text-sm">{t("No updates have been drafted for this opportunity.")}</p>
              ) : (
                <ol className="mt-4 divide-y divide-[var(--line)]">
                  {updates.items.map((update) => (
                    <li key={update.id}>
                      <Link href={`/admin/project-updates/${update.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-[var(--accent)]">
                        <span>
                          <span className="block text-sm font-medium">{update.title}</span>
                          <span className="muted mt-1 block text-xs">{update.author.displayName} · {update.locale.toUpperCase()}</span>
                        </span>
                        <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px]">{t(update.status.replaceAll("_", " "))}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              {updates.hasMore ? <p className="muted mt-3 text-xs">{t("Showing the first 30 updates.")}</p> : null}
            </section>
            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <h2 className="text-sm font-semibold">{t("Revision history")}</h2>
              <ol className="mt-4 space-y-3">
                {project.revisions.map((revision) => (
                  <li key={revision.revisionNumber} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--line)] p-3 text-xs">
                    <span>{t("Revision")} {revision.revisionNumber} · editor {revision.editorId}</span>
                    <div className="flex items-center gap-3">
                      <time className="muted" dateTime={revision.createdAt}>{formatUtcDateTime(revision.createdAt, adminLocale)}</time>
                      <Link
                        href={`/admin/projects/${project.id}/revisions/${revision.revisionNumber}`}
                        className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold hover:border-[var(--accent)]"
                      >
                        {t("COMPARE ↗")}
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <aside className="space-y-5">
            <ProjectWorkflowActions contentId={project.id} contentType="project" status={project.status} authorId={project.author.id} actorId={adminUser.id} role={adminUser.role} />
            <div className="panel space-y-3 p-5 text-xs">
              <p className="eyebrow">{t("EDITORIAL TIMELINE")}</p>
              <p className="muted">{t("Submitted")}: {project.submittedAt ? new Date(project.submittedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Approved")}: {project.approvedAt ? new Date(project.approvedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Published")}: {project.publishedAt ? new Date(project.publishedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Archived")}: {project.archivedAt ? new Date(project.archivedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
