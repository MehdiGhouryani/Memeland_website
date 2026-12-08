import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { BrandEmptyState } from "@/components/brand-empty-state";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { getOpportunityTypeLabel } from "@/lib/i18n/content-labels";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import { getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";
import { publicProjectUpdateListQuerySchema } from "@/modules/content/project-contracts";

export const dynamic = "force-dynamic";

type SearchParams = { page?: string; q?: string };

function parseUpdatesQuery(params: SearchParams, locale: SupportedLocale) {
  const parsed = publicProjectUpdateListQuerySchema.safeParse({
    locale, page: params.page ?? "1", pageSize: 24, search: params.q,
  });
  return parsed.success
    ? parsed.data
    : publicProjectUpdateListQuerySchema.parse({ locale, page: 1, pageSize: 24 });
}

function pageHref(query: ReturnType<typeof parseUpdatesQuery>, pageNumber: number, locale: SupportedLocale) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.search) params.set("q", query.search);
  const base = localizePathname("/updates", locale);
  const search = params.toString();
  return search ? base + "?" + search : base;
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

type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const query = parseUpdatesQuery(params, locale);
  const updates = await getPublishedProjectUpdateSummaries({ ...query, pageSize: 1 });
  const copy = getMessages(locale).updates;
  const hasSearch = Boolean(query.search);
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: localizePathname("/updates", updates.items[0]?.locale ?? locale),
    indexable: !hasSearch && query.page === 1 && updates.items.length > 0 && updates.items.every((update) => update.locale === locale),
  });
}

export default async function UpdatesPage({ searchParams }: PageProps) {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const query = parseUpdatesQuery(params, locale);
  const hasSearch = Boolean(query.search);
  const updates = await getPublishedProjectUpdateSummaries(query);
  const copy = getMessages(locale).updates;

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description} compact>
      <ResearchSectionNav active="updates" locale={locale} />
      <div className="updates-page-tools">
        <p className="updates-page-tools__note">{copy.publishedOnly}</p>
        <Link href={localizePathname("/market", locale) + "?channel=PUBLIC"} className="updates-page-tools__secondary">
          {copy.publicCalls} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <details className="updates-search" open={hasSearch}>
        <summary>{copy.findUpdates}</summary>
        <form action={localizePathname("/updates", locale)} method="get" className="updates-search__form">
          <label htmlFor="updates-search-query">{copy.queryLabel}</label>
          <div className="updates-search__controls">
            <input id="updates-search-query" type="search" name="q" minLength={2} maxLength={80}
              placeholder={copy.queryPlaceholder} defaultValue={query.search ?? ""} />
            <button type="submit" className="button-primary">{copy.search}</button>
            {hasSearch ? <Link href={localizePathname("/updates", locale)} className="updates-search__clear">{copy.clear}</Link> : null}
          </div>
        </form>
      </details>

      {updates.items.length === 0 ? (
        <BrandEmptyState
          eyebrow={query.page === 1 ? copy.archive : copy.endArchive}
          title={hasSearch ? copy.noMatch : query.page === 1 ? copy.noPublished : copy.noMore}
          description={hasSearch ? copy.tryAnother : query.page === 1 ? copy.reviewedWillAppear : copy.returnLatest}
          action={hasSearch || query.page > 1 ? (
            <Link href={localizePathname("/updates", locale)} className="button-secondary">
              {hasSearch ? copy.clearSearch : copy.returnLatest}
            </Link>
          ) : undefined}
        />
      ) : (
        <>
          <div className="updates-feed">
            {groupUpdatesByDay(updates.items).map(([day, dayUpdates]) => (
              <section key={day} className="updates-day" aria-label={copy.from + " " + formatDate(locale, day, { dateStyle: "long" })}>
                <div className="updates-day__heading"><time dateTime={day}>{formatDate(locale, day, { dateStyle: "long" })}</time></div>
                <div className="updates-day__items">
                  {dayUpdates.map((update) => (
                    <article key={update.id} className="updates-entry" lang={update.locale} dir={update.locale === "fa" ? "rtl" : "ltr"}>
                      <div className="updates-entry__meta">
                        <span className="updates-entry__project-type">{getOpportunityTypeLabel(update.project.opportunityType, locale)}</span>
                        <span>{copy.by} {update.author.displayName}</span>
                        <time dateTime={update.publishedAt}>{formatDate(locale, update.publishedAt)}</time>
                      </div>
                      {update.locale !== locale ? (
                        <p className="muted mb-2 text-[10px]" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                          {update.locale === "en" ? getMessages(locale).language.contentEnglish : getMessages(locale).language.contentPersian}
                        </p>
                      ) : null}
                      <h2 className="updates-entry__title">{update.title}</h2>
                      <div className="updates-entry__project">
                        <Link href={localizePathname("/projects/" + update.project.slug, locale)}>{update.project.name}</Link>
                        {update.project.symbol ? <span dir="ltr">{update.project.symbol}</span> : null}
                        {update.project.chainId ? <span dir="ltr">{update.project.chainId}</span> : null}
                      </div>
                      <RichTextRenderer document={update.body} className="updates-entry__body article-copy" />
                      {update.sources.length > 0 ? (
                        <details className="updates-entry__sources">
                          <summary>{copy.sources} ({update.sources.length})</summary>
                          <ol>
                            {update.sources.map((source) => (
                              <li key={source.canonicalUrl}>
                                <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer">{source.title} <span aria-hidden="true">↗</span></a>
                                {source.publisher ? <span>{source.publisher}</span> : null}
                              </li>
                            ))}
                          </ol>
                        </details>
                      ) : <p className="updates-entry__no-sources">{copy.noSources}</p>}
                      <div className="updates-entry__footer">
                        <Link href={localizePathname("/projects/" + update.project.slug, locale) + "#project-updates-" + update.id}>
                          {copy.projectContext} <span aria-hidden="true">↗</span>
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {(query.page > 1 || updates.hasMore) ? (
            <nav className="updates-pagination" aria-label={copy.pagination}>
              {query.page > 1 ? <Link href={pageHref(query, query.page - 1, locale)}>← {copy.newer}</Link> : <span />}
              <span>{copy.page} {query.page}</span>
              {updates.hasMore ? <Link href={pageHref(query, query.page + 1, locale)}>{copy.older} →</Link> : <span />}
            </nav>
          ) : null}
        </>
      )}
    </PageFrame>
  );
}
