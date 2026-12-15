import { formatUtcDateTime } from "@/lib/i18n/format";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminArticle } from "@/modules/content/article-service";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { ArticleWorkflowActions } from "./workflow-actions";
import { CreateContentTranslationButton } from "@/modules/content/create-translation-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Article review | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ translationId: string }>;
};

export default async function AdminArticleDetailPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { translationId } = await params;
  let article;
  try {
    article = await getAdminArticle(translationId);
  } catch {
    notFound();
  }

  const canEdit = article.status === "DRAFT" &&
    (adminUser.role === "OWNER" || adminUser.id === article.author.id);

  return (
    <main className="min-h-screen">
      <section className="container py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">{t("← ARTICLES")}</Link>
          <Link href={`/admin/articles/${article.id}/preview`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("PRIVATE PREVIEW")}</Link>
          {canEdit ? (
            <Link href={`/admin/articles/${article.id}/edit`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("EDIT DRAFT")}</Link>
          ) : null}
        </div>
        <section className="panel mb-8 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">{t("LANGUAGE VERSIONS")}</p>
              <p className="muted mt-2 text-xs">{t("Each locale has its own draft, revision history and independent review status.")}</p>
            </div>
            {(article.status === "PUBLISHED" || article.status === "DRAFT") ? (
              <CreateContentTranslationButton contentType="article" translationId={article.id} sourceLocale={article.locale} existingLocales={article.translations.map((translation) => translation.locale)} />
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {article.translations.map((translation) => (
              <Link key={translation.id} href={`/admin/articles/${translation.id}`} aria-current={translation.id === article.id ? "page" : undefined} className="rounded-full border border-[var(--line)] px-4 py-2 text-[10px] font-semibold">
                {translation.locale.toUpperCase()} · {t(translation.status.replaceAll("_", " "))}{translation.id === article.id ? " · " + t("CURRENT") : ""}
              </Link>
            ))}
          </div>
        </section>
        {article.status === "DRAFT" && article.translations.some((translation) => translation.locale !== article.locale) ? (
          <p className="mb-6 rounded-lg border border-[var(--line)] p-4 text-xs leading-6">{t("Translation draft template: the source-language text was copied as a starting point. Translate the title, excerpt, body and SEO fields before submitting it for independent review.")}</p>
        ) : null}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-7 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(article.status.replaceAll("_", " "))}</span>
              <span className="muted text-xs">{article.locale.toUpperCase()} · {article.slug}</span>
            </div>
            <p className="eyebrow mb-3">{article.category.label ?? t("UNCATEGORIZED")}</p>
            <h1 className="section-title">{article.title}</h1>
            <p className="muted mt-5 text-sm leading-7">{article.excerpt}</p>
            <div className="mt-8 flex flex-wrap gap-5 border-y border-[var(--line)] py-4 text-xs text-[var(--muted)]">
              <span>{t("Author")}: {article.author.displayName}</span>
              <span>{t("Reviewer")}: {article.reviewer?.displayName ?? t("Not reviewed")}</span>
              <span>{article.revisions.length} {t("recent revisions shown")}</span>
            </div>
            <div className="mt-10">
              <RichTextRenderer document={article.body} className="article-copy space-y-6 text-sm leading-8" />
            </div>
            {article.sources.length > 0 ? (
              <section className="mt-10 border-t border-[var(--line)] pt-6">
                <h2 className="text-sm font-semibold">{t("Linked sources")}</h2>
                <ul className="mt-4 space-y-3">
                  {article.sources.map((source) => (
                    <li key={source.id}>
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent)] hover:underline">{source.title}</a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <h2 className="text-sm font-semibold">{t("Revision history")}</h2>
              <ol className="mt-4 space-y-3">
                {article.revisions.map((revision) => (
                  <li key={revision.revisionNumber} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--line)] p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{t("Revision")} {revision.revisionNumber}</p>
                      <p className="muted mt-1">{t("Editor")} {revision.editorId}</p>
                      <time className="muted mt-1 block" dateTime={revision.createdAt}>{formatUtcDateTime(revision.createdAt, adminLocale)}</time>
                    </div>
                    <Link
                      href={`/admin/articles/${article.id}/revisions/${revision.revisionNumber}`}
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
            <ArticleWorkflowActions
              articleId={article.id}
              status={article.status}
              authorId={article.author.id}
              actorId={adminUser.id}
              role={adminUser.role}
            />
            <div className="panel space-y-3 p-5 text-xs">
              <p className="eyebrow">{t("EDITORIAL TIMELINE")}</p>
              <p className="muted">{t("Submitted")}: {article.submittedAt ? new Date(article.submittedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Approved")}: {article.approvedAt ? new Date(article.approvedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Published")}: {article.publishedAt ? new Date(article.publishedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
              <p className="muted">{t("Archived")}: {article.archivedAt ? new Date(article.archivedAt).toLocaleString(adminLocale === "fa" ? "fa-IR" : "en") : "—"}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
