import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminArticle, getAdminArticleRevision } from "@/modules/content/article-service";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { richTextDocumentSchema } from "@/modules/content/contracts";
import { RevisionRestoreButton } from "@/modules/content/revision-restore-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Article revision comparison | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ translationId: string; revisionNumber: string }>;
};

export default async function ArticleRevisionComparisonPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);

  const { translationId, revisionNumber: rawRevisionNumber } = await params;
  const revisionNumber = Number(rawRevisionNumber);
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  let article: Awaited<ReturnType<typeof getAdminArticle>>;
  let revision: Awaited<ReturnType<typeof getAdminArticleRevision>>;
  try {
    [article, revision] = await Promise.all([
      getAdminArticle(translationId),
      getAdminArticleRevision(translationId, revisionNumber),
    ]);
  } catch {
    notFound();
  }

  const previousBody = richTextDocumentSchema.safeParse(revision.snapshot.body);
  const currentBody = richTextDocumentSchema.safeParse(article.body);
  if (!previousBody.success || !currentBody.success) notFound();

  const rows = [
    { label: "Title", before: revision.snapshot.title, after: article.title },
    { label: "URL slug", before: revision.snapshot.slug, after: article.slug },
    { label: "Summary", before: revision.snapshot.excerpt, after: article.excerpt },
    { label: "Category ID", before: revision.snapshot.categoryId, after: article.category.id },
    { label: "SEO title", before: revision.snapshot.seoTitle ?? "—", after: article.seoTitle ?? "—" },
    { label: "SEO description", before: revision.snapshot.seoDescription ?? "—", after: article.seoDescription ?? "—" },
    {
      label: "Source references",
      before: `${revision.snapshot.sourceReferenceIds.length} attached`,
      after: `${article.sources.length} attached`,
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
              Revision {revision.revisionNumber} · editor {revision.editorId} · {new Date(revision.createdAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en")}
            </p>
          </div>
          <Link href={`/admin/articles/${article.id}`} className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">
            {t("BACK TO ARTICLE")}
          </Link>
        </div>

        <div className="panel mb-7 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="eyebrow">{t("RESTORE POLICY")}</p>
            <p className="muted mt-2 max-w-2xl text-xs leading-6">
              Restoring a historical version never edits or deletes an existing revision. It creates a new revision from the selected snapshot and is available only while this article is a draft.
            </p>
          </div>
          <RevisionRestoreButton
            resource="articles"
            translationId={article.id}
            revisionNumber={revision.revisionNumber}
            canRestore={article.status === "DRAFT"}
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
            <p className="muted mt-2 text-xs leading-6">{revision.snapshot.excerpt}</p>
            <div className="article-copy mt-6 text-sm leading-8">
              <RichTextRenderer document={previousBody.data} />
            </div>
          </section>
          <section className="panel min-w-0 p-5">
            <p className="eyebrow">{t("CURRENT DRAFT")}</p>
            <h2 className="mt-2 text-lg font-semibold">{article.title}</h2>
            <p className="muted mt-2 text-xs leading-6">{article.excerpt}</p>
            <div className="article-copy mt-6 text-sm leading-8">
              <RichTextRenderer document={currentBody.data} />
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
