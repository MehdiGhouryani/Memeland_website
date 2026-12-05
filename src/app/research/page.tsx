import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedArticleSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

function requestedPage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const pageNumber = requestedPage(params.page);
  const page = await getPublishedArticleSummaries({ locale: "en", page: pageNumber, pageSize: 1 });
  return createPageMetadata({
    title: "Research",
    description: "MEMELAND articles, explainers, DEX market perspectives and educational research.",
    path: "/research",
    indexable: pageNumber === 1 && page.items.length > 0,
  });
}

export default async function ResearchPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const pageNumber = requestedPage(params.page);
  const page = await getPublishedArticleSummaries({ locale: "en", page: pageNumber, pageSize: 24 });

  return (
    <PageFrame
      eyebrow="RESEARCH"
      title="Articles and market perspectives."
      description="Long-form research, market notes and explainers. Each published piece identifies its date, scope, sources and material limitations."
    >
      <ResearchSectionNav active="articles" />

      {page.items.length === 0 && pageNumber === 1 ? (
        <div className="panel p-8 md:p-12">
          <p className="eyebrow">ARTICLES</p>
          <h2 className="mt-5 text-2xl">No research has been published yet.</h2>
          <p className="muted mt-3 max-w-xl text-sm leading-7">
            Articles will appear here after editorial review and publication.
          </p>
        </div>
      ) : page.items.length === 0 ? (
        <div className="panel p-8">
          <h2 className="text-xl">No more articles on this page.</h2>
          <Link href="/research" className="mt-5 inline-flex text-xs text-[var(--accent)]">RETURN TO FIRST PAGE</Link>
        </div>
      ) : (
        <>
          <div className="research-card-grid">
            {page.items.map((article) => (
              <article key={article.locale + "-" + article.slug} className="research-card">
                <div className="research-card__meta">
                  {article.category ? <span className="research-card__category">{article.category.label}</span> : null}
                  <time dateTime={article.publishedAt}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(article.publishedAt))}
                  </time>
                  {article.featured ? <span className="research-card__featured">Featured</span> : null}
                </div>
                <h2 className="research-card__title">
                  <Link href={"/research/" + article.slug}>{article.title}</Link>
                </h2>
                <p className="research-card__excerpt">{article.excerpt}</p>
                <div className="research-card__footer">
                  <span>{article.sources.length} cited sources</span>
                  <Link href={"/research/" + article.slug}>Read article <span aria-hidden="true">↗</span></Link>
                </div>
              </article>
            ))}
          </div>
          <nav aria-label="Research pagination" className="research-pagination">
            {pageNumber > 1 ? (
              <Link href={pageNumber === 2 ? "/research" : "/research?page=" + (pageNumber - 1)}>← Newer articles</Link>
            ) : <span />}
            <span>Page {pageNumber}</span>
            {page.hasMore ? (
              <Link href={"/research?page=" + (pageNumber + 1)}>Older articles →</Link>
            ) : <span />}
          </nav>
        </>
      )}
    </PageFrame>
  );
}
