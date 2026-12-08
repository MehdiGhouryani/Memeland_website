import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedArticleDetail } from "@/modules/content/public-dal";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };

async function loadArticle(slug: string, locale: Awaited<ReturnType<typeof getRequestLocale>>) {
  return getPublishedArticleDetail({ locale, slug });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const article = await loadArticle(slug, locale);
  const copy = getMessages(locale).articleDetail;

  if (!article) {
    return { title: copy.notFound + " | MemeLand", robots: { index: false, follow: false } };
  }

  const metadata = createPageMetadata({
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    path: localizePathname("/research/" + article.slug, article.locale),
    indexable: article.locale === locale,
  });

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: article.publishedAt,
      authors: [article.author.displayName],
      section: article.category?.label ?? "Research",
    },
    twitter: { ...metadata.twitter, card: "summary" },
  };
}

export default async function ResearchArticlePage({ params }: PageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const [article, allMessages] = await Promise.all([
    loadArticle(slug, locale),
    Promise.resolve(getMessages(locale)),
  ]);
  if (!article) notFound();

  const copy = allMessages.articleDetail;
  const canonicalPath = localizePathname("/research/" + article.slug, article.locale);
  const canonicalUrl = new URL(canonicalPath, env.APP_URL).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${canonicalUrl}#article`,
    headline: article.title,
    description: article.seoDescription ?? article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: article.author.displayName },
    publisher: { "@type": "Organization", name: "MemeLand", url: env.APP_URL },
    inLanguage: article.locale,
    ...(article.category ? { articleSection: article.category.label } : {}),
    citation: article.sources.map((source) => ({
      "@type": "CreativeWork",
      name: source.title,
      url: source.canonicalUrl,
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <PageFrame
        locale={locale}
        layout="article"
        eyebrow={article.category?.label ?? allMessages.research.eyebrow}
        title={article.title}
        description={article.excerpt}
        compact
      >
        <ResearchSectionNav active="articles" locale={locale} />
        <article className="research-article">
          <div className="research-article__meta" aria-label={copy.details} lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
            <div className="research-article__meta-item">
              <span className="research-article__meta-label">{copy.published}</span>
              <time dateTime={article.publishedAt}>{formatDate(locale, article.publishedAt, { dateStyle: "long" })}</time>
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
            <Link href={localizePathname("/research", locale)}>← {copy.back}</Link>
          </div>
        </article>
      </PageFrame>
    </>
  );
}
