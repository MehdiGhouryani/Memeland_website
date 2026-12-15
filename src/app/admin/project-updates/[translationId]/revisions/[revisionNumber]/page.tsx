import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminProjectUpdate, getAdminProjectUpdateRevision } from "@/modules/content/project-service";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { richTextDocumentSchema } from "@/modules/content/contracts";
import { RevisionRestoreButton } from "@/modules/content/revision-restore-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project Update revision comparison | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ translationId: string; revisionNumber: string }>;
};

export default async function ProjectUpdateRevisionComparisonPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);

  const { translationId, revisionNumber: rawRevisionNumber } = await params;
  const revisionNumber = Number(rawRevisionNumber);
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  let update: Awaited<ReturnType<typeof getAdminProjectUpdate>>;
  let revision: Awaited<ReturnType<typeof getAdminProjectUpdateRevision>>;
  try {
    [update, revision] = await Promise.all([
      getAdminProjectUpdate(translationId),
      getAdminProjectUpdateRevision(translationId, revisionNumber),
    ]);
  } catch {
    notFound();
  }

  const previousBody = richTextDocumentSchema.safeParse(revision.snapshot.body);
  const currentBody = richTextDocumentSchema.safeParse(update.body);
  if (!previousBody.success || !currentBody.success) notFound();

  const rows = [
    { label: "Title", before: revision.snapshot.title, after: update.title },
    { label: "Locale", before: revision.snapshot.locale, after: update.locale },
    {
      label: "Source references",
      before: revision.snapshot.sourceReferenceIds.join(", ") || "None",
      after: update.sourceReferenceIds.join(", ") || "None",
    },
  ];
  const changedCount = rows.filter((row) => row.before !== row.after).length;

  return (
    <main className="min-h-screen">
      <section className="container max-w-7xl py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">{t("IMMUTABLE REVISION HISTORY")}</p>
            <h1 className="mt-2 text-2xl font-semibold">{t("Revision comparison")}</h1>
            <p className="muted mt-2 text-xs">
              Project Update revision {revision.revisionNumber} · editor {revision.editorId} · {new Date(revision.createdAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en")}
            </p>
            {update.project ? <p className="muted mt-1 text-xs">{update.project.name}</p> : null}
          </div>
          <Link href={`/admin/project-updates/${update.id}`} className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">
            {t("BACK TO UPDATE")}
          </Link>
        </div>

        <div className="panel mb-7 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="eyebrow">{t("RESTORE POLICY")}</p>
            <p className="muted mt-2 max-w-2xl text-xs leading-6">
              Restoring a historical version never edits or deletes an existing revision. It creates a new revision from the selected snapshot and is available only while this Update is a draft and its parent Project is accessible.
            </p>
          </div>
          <RevisionRestoreButton
            resource="project-updates"
            translationId={update.id}
            revisionNumber={revision.revisionNumber}
            canRestore={update.status === "DRAFT" && Boolean(update.project)}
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
                  <p className="break-words text-sm">{row.before}</p>
                </div>
                <div className="min-w-0">
                  <p className="muted mb-2 text-[10px]">{t("CURRENT DRAFT")}</p>
                  <p className="break-words text-sm">{row.after}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="panel min-w-0 p-5">
            <p className="eyebrow">REVISION {revision.revisionNumber}</p>
            <h2 className="mt-2 text-lg font-semibold">{revision.snapshot.title}</h2>
            <div className="article-copy mt-6 text-sm leading-8">
              <RichTextRenderer document={previousBody.data} />
            </div>
          </section>
          <section className="panel min-w-0 p-5">
            <p className="eyebrow">{t("CURRENT DRAFT")}</p>
            <h2 className="mt-2 text-lg font-semibold">{update.title}</h2>
            <div className="article-copy mt-6 text-sm leading-8">
              <RichTextRenderer document={currentBody.data} />
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
