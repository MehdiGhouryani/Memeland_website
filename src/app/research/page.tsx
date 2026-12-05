import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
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
    title: "Research & Insights",
    description: "MEMELAND explainers, DEX market perspectives, narrative analysis and educational research.",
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
      eyebrow="RESEARCH & INSIGHTS"
      title="Research without the noise."
      description="Long-form perspectives, market notes, and educational research. Every published piece identifies its date, scope, sources, and material limitations."
    >
      {page.items.length === 0 && pageNumber === 1 ? (
        <div className="panel p-8 md:p-12">
          <p className="eyebrow">PUBLICATION LIBRARY</p>
          <h2 className="mt-5 text-2xl">No research has been published yet.</h2>
          <p className="muted mt-3 max-w-xl text-sm leading-7">
            Articles will appear here only after independent review and editorial publication.
          </p>
        </div>
      ) : page.items.length === 0 ? (
        <div className="panel p-8">
          <h2 className="text-xl">No more articles on this page.</h2>
          <Link href="/research" className="mt-5 inline-flex text-xs text-[var(--accent)]">RETURN TO FIRST PAGE</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {page.items.map((article) => (
              <article key={`${article.locale}-${article.slug}`} className="panel flex h-full flex-col p-7 md:p-8">
                <div className="flex flex-wrap items-center gap-3 text-[10px] tracking-wider text-[var(--muted)]">
                  {article.category ? <span className="text-[var(--accent)]">{article.category.label}</span> : null}
                  <time dateTime={article.publishedAt}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(article.publishedAt))}
                  </time>
                  {article.featured ? <span className="rounded-full border border-[var(--line)] px-2 py-1">FEATURED</span> : null}
                </div>
                <h2 className="mt-6 text-2xl leading-tight">
                  <Link href={`/research/${article.slug}`} className="transition-colors hover:text-[var(--accent)]">
                    {article.title}
                  </Link>
                </h2>
                <p className="muted mt-4 flex-1 text-sm leading-7">{article.excerpt}</p>
                <div className="mt-8 flex items-center justify-between border-t border-[var(--line)] pt-5">
                  <span className="text-[10px] text-[var(--muted)]">{article.sources.length} cited sources</span>
                  <Link href={`/research/${article.slug}`} className="text-xs font-semibold text-[var(--accent)]">
                    READ RESEARCH ↗
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <nav aria-label="Research pagination" className="mt-10 flex items-center justify-between border-t border-[var(--line)] pt-6">
            {pageNumber > 1 ? (
              <Link href={pageNumber === 2 ? "/research" : `/research?page=${pageNumber - 1}`} className="text-xs text-[var(--accent)]">← NEWER ARTICLES</Link>
            ) : <span />}
            <span className="muted text-xs">Page {pageNumber}</span>
            {page.hasMore ? (
              <Link href={`/research?page=${pageNumber + 1}`} className="text-xs text-[var(--accent)]">OLDER ARTICLES →</Link>
            ) : <span />}
          </nav>
        </>
      )}
    </PageFrame>
  );
}
