import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminProject, getAdminProjectRevision } from "@/modules/content/project-service";
import { RevisionRestoreButton } from "@/modules/content/revision-restore-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project revision comparison | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type PageProps = {
  params: Promise<{ translationId: string; revisionNumber: string }>;
};

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.length > 0 ? value.join("\n") : "None";
  return String(value);
}

export default async function ProjectRevisionComparisonPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);

  const { translationId, revisionNumber: rawRevisionNumber } = await params;
  const revisionNumber = Number(rawRevisionNumber);
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  let project: Awaited<ReturnType<typeof getAdminProject>>;
  let revision: Awaited<ReturnType<typeof getAdminProjectRevision>>;
  try {
    [project, revision] = await Promise.all([
      getAdminProject(translationId),
      getAdminProjectRevision(translationId, revisionNumber),
    ]);
  } catch {
    notFound();
  }

  const rows = [
    { label: "Locale", before: displayValue(revision.snapshot.locale), after: displayValue(project.locale) },
    { label: "Slug", before: displayValue(revision.snapshot.slug), after: displayValue(project.slug) },
    { label: "Name", before: displayValue(revision.snapshot.name), after: displayValue(project.name) },
    { label: "Summary", before: displayValue(revision.snapshot.summary), after: displayValue(project.summary) },
    { label: "Thesis", before: displayValue(revision.snapshot.thesis), after: displayValue(project.thesis) },
    { label: "Risks", before: displayValue(revision.snapshot.risks), after: displayValue(project.risks) },
    { label: "Catalysts", before: displayValue(revision.snapshot.catalysts), after: displayValue(project.catalysts) },
    { label: "SEO title", before: displayValue(revision.snapshot.seoTitle), after: displayValue(project.seoTitle) },
    { label: "SEO description", before: displayValue(revision.snapshot.seoDescription), after: displayValue(project.seoDescription) },
    {
      label: "Source references",
      before: displayValue(revision.snapshot.sourceReferenceIds),
      after: displayValue(project.sources.map((source) => source.id).sort()),
    },
    { label: "Project type", before: displayValue(revision.snapshot.opportunity.opportunityType), after: displayValue(project.opportunity.opportunityType) },
    { label: "Ticker", before: displayValue(revision.snapshot.opportunity.symbol), after: displayValue(project.opportunity.symbol) },
    { label: "Chain", before: displayValue(revision.snapshot.opportunity.chainId), after: displayValue(project.opportunity.chainId) },
    { label: "Contract / mint", before: displayValue(revision.snapshot.opportunity.contractAddress), after: displayValue(project.opportunity.contractAddress) },
    { label: "DEX URL", before: displayValue(revision.snapshot.opportunity.dexUrl), after: displayValue(project.opportunity.dexUrl) },
    { label: "Website URL", before: displayValue(revision.snapshot.opportunity.websiteUrl), after: displayValue(project.opportunity.websiteUrl) },
    { label: "X / Twitter URL", before: displayValue(revision.snapshot.opportunity.twitterUrl), after: displayValue(project.opportunity.twitterUrl) },
    { label: "Telegram URL", before: displayValue(revision.snapshot.opportunity.telegramUrl), after: displayValue(project.opportunity.telegramUrl) },
  ];
  const changedCount = rows.filter((row) => row.before !== row.after).length;

  return (
    <main className="min-h-screen">
      <section className="container max-w-7xl py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">{t("IMMUTABLE REVISION HISTORY")}</p>
            <h1 className="mt-2 text-2xl font-semibold">{t("Project revision comparison")}</h1>
            <p className="muted mt-2 text-xs">
              Revision {revision.revisionNumber} · editor {revision.editorId} · {new Date(revision.createdAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en")}
            </p>
            <p className="muted mt-1 text-xs">{project.name} · {project.locale.toUpperCase()}</p>
          </div>
          <Link href={`/admin/projects/${project.id}`} className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">
            {t("BACK TO PROJECT")}
          </Link>
        </div>

        <div className="panel mb-7 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="eyebrow">{t("RESTORE POLICY")}</p>
            <p className="muted mt-2 max-w-2xl text-xs leading-6">
              Restoring a historical version never edits or deletes an existing revision. It creates a new revision from the selected snapshot and is available only while this Project is a draft. Token identity remains locked when any translation has already been published.
            </p>
          </div>
          <RevisionRestoreButton
            resource="projects"
            translationId={project.id}
            revisionNumber={revision.revisionNumber}
            canRestore={project.status === "DRAFT"}
          />
        </div>

        <section className="panel mb-7 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-5">
            <h2 className="font-semibold">{t("Field comparison")}</h2>
            <span className="muted text-xs">{changedCount} of {rows.length} fields differ</span>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {rows.map((row) => (
              <div key={row.label} className="grid gap-3 p-5 md:grid-cols-[170px_minmax(0,1fr)_minmax(0,1fr)]">
                <p className="eyebrow">{row.label}</p>
                <div className="min-w-0">
                  <p className="muted mb-2 text-[10px]">{t("SELECTED REVISION")}</p>
                  <p className="whitespace-pre-wrap break-words text-sm">{row.before}</p>
                </div>
                <div className="min-w-0">
                  <p className="muted mb-2 text-[10px]">{t("CURRENT CONTENT")}</p>
                  <p className="whitespace-pre-wrap break-words text-sm">{row.after}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
