import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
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
        eyebrow={article.category?.label ?? "RESEARCH"}
        title={article.title}
        description={article.excerpt}
      >
        <article className="mx-auto max-w-3xl">
          <div className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--line)] py-5 text-xs text-[var(--muted)]">
            <time dateTime={article.publishedAt}>
              Published {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(article.publishedAt))}
            </time>
            <span>By {article.author.displayName}</span>
            <span>{article.sources.length} cited sources</span>
          </div>
          <RichTextRenderer document={article.body} className="article-copy space-y-6 text-base leading-8 text-[var(--text)]" />
          {article.sources.length > 0 ? (
            <section className="mt-16 border-t border-[var(--line)] pt-8">
              <h2 className="section-title text-2xl">Sources and further reading</h2>
              <ol className="mt-6 space-y-4">
                {article.sources.map((source, index) => (
                  <li key={source.canonicalUrl} className="flex gap-4 text-sm">
                    <span className="muted">{index + 1}.</span>
                    <div className="min-w-0">
                      <a
                        href={source.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--accent)] hover:underline"
                      >
                        {source.title}
                      </a>
                      {source.publisher ? <p className="muted mt-1 text-xs">{source.publisher}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <aside className="panel mt-16 p-6">
            <p className="eyebrow">RESEARCH DISCLAIMER</p>
            <p className="muted mt-3 text-xs leading-6">
              This material is provided for informational and educational purposes only. It is not investment advice, an offer, or a recommendation to buy or sell any asset. Digital assets involve substantial risk; verify primary sources and consider the stated limitations independently.
            </p>
          </aside>
          <div className="mt-10">
            <Link href="/research" className="text-xs font-semibold text-[var(--accent)]">← BACK TO RESEARCH</Link>
          </div>
        </article>
      </PageFrame>
    </>
  );
}
