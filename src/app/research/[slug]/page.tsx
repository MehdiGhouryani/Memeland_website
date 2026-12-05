import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { env } from "@/lib/env";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedArticleDetail } from "@/modules/content/public-dal";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function loadArticle(slug: string) {
  return getPublishedArticleDetail({ locale: "en", slug });
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticle(slug);

  if (!article) {
    return {
      title: "Research not found | MEMELAND",
      robots: { index: false, follow: false },
    };
  }

  const metadata = createPageMetadata({
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    path: `/research/${article.slug}`,
    indexable: true,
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
    twitter: {
      ...metadata.twitter,
      card: "summary",
    },
  };
}

export default async function ResearchArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) notFound();

  const canonicalUrl = new URL(`/research/${article.slug}`, env.APP_URL).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${canonicalUrl}#article`,
    headline: article.title,
    description: article.seoDescription ?? article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: {
      "@type": "Person",
      name: article.author.displayName,
    },
    publisher: {
      "@type": "Organization",
      name: "MEMELAND",
      url: env.APP_URL,
    },
    inLanguage: "en",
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
        layout="article"
        eyebrow={article.category?.label ?? "RESEARCH"}
        title={article.title}
        description={article.excerpt}
      >
        <ResearchSectionNav active="articles" />

        <article className="research-article">
          <div className="research-article__meta" aria-label="Article details">
            <div className="research-article__meta-item">
              <span className="research-article__meta-label">Published</span>
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
            </div>
            <div className="research-article__meta-item">
              <span className="research-article__meta-label">Written by</span>
              <span>{article.author.displayName}</span>
            </div>
            <div className="research-article__meta-item">
              <span className="research-article__meta-label">References</span>
              <span>{article.sources.length}</span>
            </div>
          </div>

          <RichTextRenderer
            document={article.body}
            className="research-article__body article-copy"
          />

          {article.sources.length > 0 ? (
            <section className="research-article__sources" aria-labelledby="article-sources-title">
              <div className="research-article__sources-heading">
                <p className="eyebrow">SOURCE RECORD</p>
                <h2 id="article-sources-title">Sources and further reading</h2>
                <p>References associated with this published article.</p>
              </div>
              <ol>
                {article.sources.map((source, index) => (
                  <li key={source.canonicalUrl}>
                    <span className="research-article__source-number">{String(index + 1).padStart(2, "0")}</span>
                    <div className="research-article__source-content">
                      <a
                        href={source.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {source.title}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                      <div className="research-article__source-meta">
                        {source.publisher ? <span>{source.publisher}</span> : null}
                        {source.publishedAt ? (
                          <time dateTime={source.publishedAt}>
                            Published {formatDate(source.publishedAt)}
                          </time>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <aside className="research-article__disclaimer">
            <p className="eyebrow">RESEARCH DISCLAIMER</p>
            <p>
              This material is provided for informational and educational purposes only. It is not investment advice, an offer, or a recommendation to buy or sell any asset. Digital assets involve substantial risk; verify primary sources and consider the stated limitations independently.
            </p>
          </aside>

          <div className="research-article__back">
            <Link href="/research">← Back to Research articles</Link>
          </div>
        </article>
      </PageFrame>
    </>
  );
}
