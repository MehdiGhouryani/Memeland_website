import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

function requestedPage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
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
  const pageNumber = requestedPage(params.page);
  const updates = await getPublishedProjectUpdateSummaries({
    locale: "en",
    page: pageNumber,
    pageSize: 1,
  });

  return createPageMetadata({
    title: "Updates",
    description: "A chronological stream of reviewed, published updates to MEMELAND opportunity profiles.",
    path: "/updates",
    indexable: pageNumber === 1 && updates.items.length > 0,
  });
}

export default async function UpdatesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const pageNumber = requestedPage(params.page);
  const updates = await getPublishedProjectUpdateSummaries({
    locale: "en",
    page: pageNumber,
    pageSize: 24,
  });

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

      {updates.items.length === 0 ? (
        <div className="updates-empty panel">
          <p className="eyebrow">{pageNumber === 1 ? "UPDATE ARCHIVE" : "END OF ARCHIVE"}</p>
          <h2>{pageNumber === 1 ? "No project updates have been published yet." : "No more updates on this page."}</h2>
          <p>
            {pageNumber === 1
              ? "Reviewed updates will appear here when they are published against an Opportunity profile."
              : "Return to the latest published updates."}
          </p>
          {pageNumber > 1 ? (
            <Link href="/updates" className="button-secondary">Return to latest updates</Link>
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

          {(pageNumber > 1 || updates.hasMore) ? (
            <nav className="updates-pagination" aria-label="Updates pagination">
              {pageNumber > 1 ? (
                <Link href={pageNumber === 2 ? "/updates" : "/updates?page=" + (pageNumber - 1)}>
                  ← Newer updates
                </Link>
              ) : <span />}
              <span>Page {pageNumber}</span>
              {updates.hasMore ? (
                <Link href={"/updates?page=" + (pageNumber + 1)}>
                  Older updates →
                </Link>
              ) : <span />}
            </nav>
          ) : null}
        </>
      )}
    </PageFrame>
  );
}
