import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type LanguageSwitchLinks, type SupportedLocale } from "@/lib/i18n/locales";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import type { RichTextDocument } from "@/modules/content/contracts";

export type ResearchArticleTemplateData = {
  slug: string;
  locale: SupportedLocale;
  title: string;
  excerpt: string;
  publishedAt: string | null;
  category: { label: string; slug: string } | null;
  sources: {
    title: string;
    publisher: string | null;
    canonicalUrl: string;
    publishedAt?: string | null;
  }[];
  body: RichTextDocument;
  author: { displayName: string };
};

export function ResearchArticleTemplate({
  article,
  locale,
  preview = false,
  backHref,
  backLabel,
  languageSwitchLinks,
}: {
  article: ResearchArticleTemplateData;
  locale: SupportedLocale;
  preview?: boolean;
  backHref?: string;
  backLabel?: string;
  languageSwitchLinks?: LanguageSwitchLinks;
}) {
  const allMessages = getMessages(locale);
  const copy = allMessages.articleDetail;

  return (
    <PageFrame
      locale={locale}
      layout="article"
      eyebrow={article.category?.label ?? allMessages.research.eyebrow}
      title={article.title}
      description={article.excerpt}
      compact
      languageSwitchLinks={languageSwitchLinks}
    >
      <ResearchSectionNav active="articles" locale={locale} />
      <article className="research-article">
        <div className="research-article__meta" aria-label={copy.details} lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
          <div className="research-article__meta-item">
            <span className="research-article__meta-label">{article.publishedAt ? copy.published : preview ? "Preview" : copy.published}</span>
            {article.publishedAt ? (
              <time dateTime={article.publishedAt}>{formatDate(locale, article.publishedAt, { dateStyle: "long" })}</time>
            ) : (
              <span>{preview ? "Not published" : "—"}</span>
            )}
          </div>
          <div className="research-article__meta-item">
            <span className="research-article__meta-label">{copy.writtenBy}</span>
            <span>{article.author.displayName}</span>
          </div>
          <div className="research-article__meta-item">
            <span className="research-article__meta-label">{copy.references}</span>
            <span>{article.sources.length}</span>
          </div>
        </div>

        {article.locale !== locale ? (
          <p className="muted mb-4 text-xs" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
            {article.locale === "en" ? allMessages.language.contentEnglish : allMessages.language.contentPersian}
          </p>
        ) : null}
        <div lang={article.locale} dir={article.locale === "fa" ? "rtl" : "ltr"}>
          <RichTextRenderer document={article.body} className="research-article__body article-copy" />
        </div>

        {article.sources.length > 0 ? (
          <section className="research-article__sources" aria-labelledby="article-sources-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
            <div className="research-article__sources-heading">
              <p className="eyebrow">{copy.sourceRecord}</p>
              <h2 id="article-sources-title">{copy.sourcesHeading}</h2>
              <p>{copy.sourcesDescription}</p>
            </div>
            <ol>
              {article.sources.map((source, index) => (
                <li key={source.canonicalUrl}>
                  <span className="research-article__source-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="research-article__source-content">
                    <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" dir="auto">
                      {source.title}<span aria-hidden="true"> ↗</span>
                    </a>
                    <div className="research-article__source-meta" dir="auto">
                      {source.publisher ? <span>{source.publisher}</span> : null}
                      {source.publishedAt ? (
                        <time dateTime={source.publishedAt}>{copy.publishedPrefix} {formatDate(locale, source.publishedAt)}</time>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <aside className="research-article__disclaimer" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
          <p className="eyebrow">{copy.disclaimerEyebrow}</p>
          <p>{copy.disclaimer}</p>
        </aside>

        <div className="research-article__back" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
          <Link href={backHref ?? localizePathname("/research", locale)}>← {backLabel ?? copy.back}</Link>
        </div>
      </article>
    </PageFrame>
  );
}
