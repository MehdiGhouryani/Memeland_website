import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";
import { publicProjectUpdateListQuerySchema } from "@/modules/content/project-contracts";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ page?: string; q?: string }>;
};

function parseUpdatesQuery(params: { page?: string; q?: string }) {
  const parsed = publicProjectUpdateListQuerySchema.safeParse({
    locale: "en",
    page: params.page ?? "1",
    pageSize: 24,
    search: params.q,
  });

  return parsed.success
    ? parsed.data
    : publicProjectUpdateListQuerySchema.parse({ locale: "en", page: 1, pageSize: 24 });
}

function pageHref(query: ReturnType<typeof parseUpdatesQuery>, pageNumber: number) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.search) params.set("q", query.search);
  const search = params.toString();
  return search ? "/updates?" + search : "/updates";
}

function formatUpdateDate(value: string, style: "medium" | "long" = "medium") {
  return new Intl.DateTimeFormat("en", {
    dateStyle: style,
    timeZone: "UTC",
  }).format(new Date(value));
}

function groupUpdatesByDay<T extends { publishedAt: string }>(updates: T[]) {
  const groups = new Map<string, T[]>();
  for (const update of updates) {
    const day = update.publishedAt.slice(0, 10);
    const group = groups.get(day) ?? [];
    group.push(update);
    groups.set(day, group);
  }
  return Array.from(groups.entries());
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = parseUpdatesQuery(params);
  const updates = await getPublishedProjectUpdateSummaries({ ...query, pageSize: 1 });
  const hasSearch = Boolean(query.search);

  return createPageMetadata({
    title: "Updates",
    description: "A chronological stream of reviewed, published updates to MEMELAND opportunity profiles.",
    path: "/updates",
    indexable: !hasSearch && query.page === 1 && updates.items.length > 0,
  });
}

export default async function UpdatesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = parseUpdatesQuery(params);
  const hasSearch = Boolean(query.search);
  const updates = await getPublishedProjectUpdateSummaries(query);


  return (
    <PageFrame
      eyebrow="MEMELAND UPDATES"
      title="What changes across opportunities."
      description="A time-ordered record of material developments. Each update is reviewed, published and linked to its full Opportunity context."
    >
      <ResearchSectionNav active="updates" />
      <div className="updates-page-tools">
        <p className="updates-page-tools__note">Published updates only · Dates shown in UTC</p>
        <Link href="/calls" className="updates-page-tools__secondary">
          Public Calls <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <details className="updates-search" open={hasSearch}>
        <summary>Find updates by project or token</summary>
        <form action="/updates" method="get" className="updates-search__form">
          <label htmlFor="updates-search-query">Project name or token symbol</label>
          <div className="updates-search__controls">
            <input
              id="updates-search-query"
              type="search"
              name="q"
              minLength={2}
              maxLength={80}
              placeholder="e.g. Ethereum or ETH"
              defaultValue={query.search ?? ""}
            />
            <button type="submit" className="button-primary">Search</button>
            {hasSearch ? <Link href="/updates" className="updates-search__clear">Clear</Link> : null}
          </div>
        </form>
      </details>

      {updates.items.length === 0 ? (
        <div className="updates-empty panel">
          <p className="eyebrow">{query.page === 1 ? "UPDATE ARCHIVE" : "END OF ARCHIVE"}</p>
          <h2>{hasSearch ? "No updates match this search." : query.page === 1 ? "No project updates have been published yet." : "No more updates on this page."}</h2>
          <p>
            {hasSearch
              ? "Try another project name or token symbol."
              : query.page === 1
                ? "Reviewed updates will appear here when they are published against an Opportunity profile."
                : "Return to the latest published updates."}
          </p>
          {hasSearch || query.page > 1 ? (
            <Link href="/updates" className="button-secondary">{hasSearch ? "Clear search" : "Return to latest updates"}</Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="updates-feed">
            {groupUpdatesByDay(updates.items).map(([day, dayUpdates]) => (
              <section key={day} className="updates-day" aria-label={"Updates from " + formatUpdateDate(day + "T12:00:00Z", "long")}>
                <div className="updates-day__heading">
                  <time dateTime={day}>{formatUpdateDate(day + "T12:00:00Z", "long")}</time>
                </div>
                <div className="updates-day__items">
                  {dayUpdates.map((update) => (
                    <article key={update.id} className="updates-entry">
                      <div className="updates-entry__meta">
                        <span className="updates-entry__project-type">{update.project.opportunityType.replaceAll("_", " ")}</span>
                        <span>By {update.author.displayName}</span>
                        <time dateTime={update.publishedAt}>{formatUpdateDate(update.publishedAt)}</time>
                      </div>
                      <h2 className="updates-entry__title">{update.title}</h2>
                      <div className="updates-entry__project">
                        <Link href={"/projects/" + update.project.slug}>
                          {update.project.name}
                        </Link>
                        {update.project.symbol ? <span>{update.project.symbol}</span> : null}
                        {update.project.chainId ? <span>{update.project.chainId}</span> : null}
                      </div>
                      <RichTextRenderer
                        document={update.body}
                        className="updates-entry__body article-copy"
                      />
                      {update.sources.length > 0 ? (
                        <details className="updates-entry__sources">
                          <summary>Sources ({update.sources.length})</summary>
                          <ol>
                            {update.sources.map((source) => (
                              <li key={source.canonicalUrl}>
                                <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer">
                                  {source.title} <span aria-hidden="true">↗</span>
                                </a>
                                {source.publisher ? <span>{source.publisher}</span> : null}
                              </li>
                            ))}
                          </ol>
                        </details>
                      ) : (
                        <p className="updates-entry__no-sources">No update-specific source references are linked.</p>
                      )}
                      <div className="updates-entry__footer">
                        <Link href={"/projects/" + update.project.slug + "#project-updates-" + update.id}>
                          Open project context <span aria-hidden="true">↗</span>
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {(query.page > 1 || updates.hasMore) ? (
            <nav className="updates-pagination" aria-label="Updates pagination">
              {query.page > 1 ? (
                <Link href={pageHref(query, query.page - 1)}>← Newer updates</Link>
              ) : <span />}
              <span>Page {query.page}</span>
              {updates.hasMore ? (
                <Link href={pageHref(query, query.page + 1)}>Older updates →</Link>
              ) : <span />}
            </nav>
          ) : null}
        </>
      )}
    </PageFrame>
  );
}
