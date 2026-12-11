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
import { getPublishedProjectSummaries } from "@/modules/content/public-dal";
import { publicOpportunityListQuerySchema } from "@/modules/content/project-contracts";

export const dynamic = "force-dynamic";

type SearchParams = { page?: string; type?: string; symbol?: string };

function parseOpportunityQuery(params: SearchParams, locale: SupportedLocale) {
  const parsed = publicOpportunityListQuerySchema.safeParse({
    locale, page: params.page ?? "1", pageSize: 24,
    opportunityType: params.type, symbol: params.symbol,
  });
  return parsed.success
    ? parsed.data
    : publicOpportunityListQuerySchema.parse({ locale, page: 1, pageSize: 24 });
}

function pageHref(query: ReturnType<typeof parseOpportunityQuery>, pageNumber: number, locale: SupportedLocale) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.opportunityType) params.set("type", query.opportunityType);
  if (query.symbol) params.set("symbol", query.symbol);
  const base = localizePathname("/projects", locale);
  const search = params.toString();
  return search ? base + "?" + search : base;
}


type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const parsedQuery = publicOpportunityListQuerySchema.safeParse({
    locale, page: params.page ?? "1", pageSize: 24,
    opportunityType: params.type, symbol: params.symbol,
  });
  const query = parseOpportunityQuery(params, locale);
  const projects = await getPublishedProjectSummaries({ ...query, pageSize: 1 });
  const copy = getMessages(locale).opportunities;
  const hasFilters = Boolean(query.opportunityType || query.symbol);
  const canonicalLocale = projects.items[0]?.locale ?? locale;
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: pageHref(query, query.page, canonicalLocale),
    indexable: parsedQuery.success && !hasFilters && query.page === 1 && projects.items.length > 0 && projects.items.every((project) => project.locale === locale),
  });
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const query = parseOpportunityQuery(params, locale);
  const projects = await getPublishedProjectSummaries(query);
  const copy = getMessages(locale).opportunities;
  const hasFilters = Boolean(query.opportunityType || query.symbol);
  const path = localizePathname("/projects", locale);

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description} compact>
      <ResearchSectionNav active="opportunities" locale={locale} />
      <div className="opportunity-tools">
        <details className="opportunity-filter" open={hasFilters}>
          <summary>
            <span className="opportunity-filter__icon" aria-hidden="true">⌁</span>
            <span>{copy.filter}</span>
            {hasFilters ? <span className="opportunity-filter__active">{copy.active}</span> : null}
            <span className="opportunity-filter__chevron" aria-hidden="true">⌄</span>
          </summary>
          <form action={path} method="get" className="opportunity-filter__form">
            <label>
              <span>{copy.type}</span>
              <select className="form-control" name="type" defaultValue={query.opportunityType ?? ""}>
                <option value="">{copy.allTypes}</option>
                <option value="TOKEN">{copy.token}</option>
                <option value="PROTOCOL">{copy.protocol}</option>
                <option value="PRODUCT">{copy.product}</option>
                <option value="NARRATIVE">{copy.narrative}</option>
                <option value="UNCLASSIFIED">{copy.unclassified}</option>
              </select>
            </label>
            <label>
              <span>{copy.symbol}</span>
              <input className="form-control" type="text" name="symbol" inputMode="text" autoCapitalize="characters"
                placeholder={copy.symbolPlaceholder} defaultValue={query.symbol ?? ""} maxLength={24} dir="ltr" />
            </label>
            <div className="opportunity-filter__actions">
              <button type="submit" className="button-primary">{copy.apply}</button>
              {hasFilters ? <Link href={path} className="opportunity-filter__clear">{copy.clear}</Link> : null}
            </div>
          </form>
        </details>
      </div>

      {projects.items.length === 0 ? (
        <BrandEmptyState
          eyebrow={hasFilters ? copy.noMatchesEyebrow : copy.directoryEyebrow}
          title={hasFilters ? copy.noMatches : query.page === 1 ? copy.noPublished : copy.noMore}
          description={hasFilters ? copy.tryAnother : query.page === 1 ? copy.approvedOnly : copy.returnLatest}
          action={hasFilters || query.page > 1 ? (
            <Link href={path} className="button-secondary">{hasFilters ? copy.clearFilters : copy.returnFirstPage}</Link>
          ) : undefined}
        />
      ) : (
        <>
          <div className={"opportunity-card-grid" + (projects.items.length === 1 ? " opportunity-card-grid--single" : "")}>
            {projects.items.map((project) => {
              const type = project.opportunity.opportunityType;
              const detailPath = localizePathname("/projects/" + project.slug, locale);
              return (
                <article key={project.slug} className="opportunity-card" lang={project.locale} dir={project.locale === "fa" ? "rtl" : "ltr"}>
                  <div className="opportunity-card__topline">
                    <span className="opportunity-card__type">{getOpportunityTypeLabel(type, locale)}</span>
                    <time dateTime={project.publishedAt}>{formatDate(locale, project.publishedAt, { dateStyle: "medium" })}</time>
                  </div>
                  <h2 className="opportunity-card__title"><Link href={detailPath}>{project.name}</Link></h2>
                  {type === "TOKEN" && project.opportunity.symbol ? (
                    <div className="opportunity-card__identity" dir="ltr">
                      <span>{project.opportunity.symbol}</span>
                      {project.opportunity.chainId ? <span>{project.opportunity.chainId}</span> : null}
                    </div>
                  ) : null}
                  {project.locale !== locale ? (
                    <p className="muted mt-2 text-[10px]">
                      {project.locale === "en" ? getMessages(locale).language.contentEnglish : getMessages(locale).language.contentPersian}
                    </p>
                  ) : null}
                  <p className="opportunity-card__summary">{project.summary}</p>
                  <div className="opportunity-card__footer">
                    <span>{project.sources.length} {copy.citedSources}</span>
                    <Link href={detailPath}>{copy.exploreProfile} <span aria-hidden="true">↗</span></Link>
                  </div>
                </article>
              );
            })}
          </div>
          {(query.page > 1 || projects.hasMore) ? (
            <nav aria-label={copy.pagination} className="opportunity-pagination">
              {query.page > 1 ? <Link href={pageHref(query, query.page - 1, locale)}>← {copy.newer}</Link> : <span />}
              <span>{copy.page} {query.page}</span>
              {projects.hasMore ? <Link href={pageHref(query, query.page + 1, locale)}>{copy.older} →</Link> : <span />}
            </nav>
          ) : null}
        </>
      )}
    </PageFrame>
  );
}
