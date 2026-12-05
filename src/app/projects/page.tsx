import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedProjectSummaries } from "@/modules/content/public-dal";
import { publicOpportunityListQuerySchema } from "@/modules/content/project-contracts";

export const dynamic = "force-dynamic";

type SearchParams = {
  page?: string;
  type?: string;
  symbol?: string;
};

function parseOpportunityQuery(params: SearchParams) {
  const parsed = publicOpportunityListQuerySchema.safeParse({
    locale: "en",
    page: params.page ?? "1",
    pageSize: 24,
    opportunityType: params.type,
    symbol: params.symbol,
  });

  return parsed.success
    ? parsed.data
    : publicOpportunityListQuerySchema.parse({ locale: "en", page: 1, pageSize: 24 });
}

function pageHref(
  query: ReturnType<typeof parseOpportunityQuery>,
  pageNumber: number,
) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.opportunityType) params.set("type", query.opportunityType);
  if (query.symbol) params.set("symbol", query.symbol);
  const search = params.toString();
  return search ? "/projects?" + search : "/projects";
}

function opportunityTypeLabel(value: string) {
  switch (value) {
    case "TOKEN": return "Token";
    case "PROTOCOL": return "Protocol";
    case "PRODUCT": return "Product";
    case "NARRATIVE": return "Narrative";
    default: return "Unclassified";
  }
}

type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = parseOpportunityQuery(params);
  const projects = await getPublishedProjectSummaries({ ...query, pageSize: 1 });
  const hasFilters = Boolean(query.opportunityType || query.symbol);

  return createPageMetadata({
    title: "Opportunities",
    description: "Explore MEMELAND opportunity profiles, project narratives, research theses, catalysts and risks.",
    path: "/projects",
    indexable: !hasFilters && query.page === 1 && projects.items.length > 0,
  });
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = parseOpportunityQuery(params);
  const projects = await getPublishedProjectSummaries(query);
  const hasFilters = Boolean(query.opportunityType || query.symbol);

  return (
    <PageFrame
      eyebrow="OPPORTUNITY RADAR"
      title="Explore the story behind the opportunity."
      description="A research-led directory for selected tokens, protocols and emerging narratives. Review the thesis, catalysts, uncertainties and risks before forming a view. Coverage is not an endorsement."
    >
      <ResearchSectionNav active="opportunities" />
      <div className="opportunity-tools">
        <details className="opportunity-filter" open={hasFilters}>
          <summary>
            <span className="opportunity-filter__icon" aria-hidden="true">⌁</span>
            <span>Filter opportunities</span>
            {hasFilters ? <span className="opportunity-filter__active">Active</span> : null}
            <span className="opportunity-filter__chevron" aria-hidden="true">⌄</span>
          </summary>
          <form action="/projects" method="get" className="opportunity-filter__form">
            <label>
              <span>Opportunity type</span>
              <select name="type" defaultValue={query.opportunityType ?? ""}>
                <option value="">All opportunity types</option>
                <option value="TOKEN">Token</option>
                <option value="PROTOCOL">Protocol</option>
                <option value="PRODUCT">Product</option>
                <option value="NARRATIVE">Narrative</option>
                <option value="UNCLASSIFIED">Unclassified</option>
              </select>
            </label>
            <label>
              <span>Token symbol</span>
              <input
                type="text"
                name="symbol"
                inputMode="text"
                autoCapitalize="characters"
                placeholder="e.g. ETH"
                defaultValue={query.symbol ?? ""}
                maxLength={24}
              />
            </label>
            <div className="opportunity-filter__actions">
              <button type="submit" className="button-primary">Apply filters</button>
              {hasFilters ? <Link href="/projects" className="opportunity-filter__clear">Clear</Link> : null}
            </div>
          </form>
        </details>
      </div>

      {projects.items.length === 0 ? (
        <div className="opportunity-empty panel">
          <p className="eyebrow">{hasFilters ? "NO MATCHES" : "OPPORTUNITY DIRECTORY"}</p>
          <h2>{hasFilters ? "No opportunities match these filters." : query.page === 1 ? "No opportunities have been published yet." : "No more opportunities on this page."}</h2>
          <p>
            {hasFilters
              ? "Try another opportunity type or token symbol."
              : query.page === 1
                ? "Opportunity profiles appear here only after research review and independent editorial approval. Token-specific fields are shown when verified information is available."
                : "Return to the latest published opportunities."}
          </p>
          {hasFilters || query.page > 1 ? (
            <Link href="/projects" className="button-secondary">
              {hasFilters ? "Clear filters" : "Return to first page"}
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="opportunity-card-grid">
            {projects.items.map((project) => {
              const type = project.opportunity.opportunityType;
              return (
                <article key={project.slug} className="opportunity-card">
                  <div className="opportunity-card__topline">
                    <span className="opportunity-card__type">{opportunityTypeLabel(type)}</span>
                    <time dateTime={project.publishedAt}>
                      {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(project.publishedAt))}
                    </time>
                  </div>
                  <h2 className="opportunity-card__title">
                    <Link href={"/projects/" + project.slug}>{project.name}</Link>
                  </h2>
                  {type === "TOKEN" && project.opportunity.symbol ? (
                    <div className="opportunity-card__identity">
                      <span>{project.opportunity.symbol}</span>
                      {project.opportunity.chainId ? <span>{project.opportunity.chainId}</span> : null}
                    </div>
                  ) : null}
                  <p className="opportunity-card__summary">{project.summary}</p>
                  <div className="opportunity-card__footer">
                    <span>{project.sources.length} cited sources</span>
                    <Link href={"/projects/" + project.slug}>Explore profile <span aria-hidden="true">↗</span></Link>
                  </div>
                </article>
              );
            })}
          </div>
          {(query.page > 1 || projects.hasMore) ? (
            <nav aria-label="Opportunity pagination" className="opportunity-pagination">
              {query.page > 1 ? <Link href={pageHref(query, query.page - 1)}>← Newer opportunities</Link> : <span />}
              <span>Page {query.page}</span>
              {projects.hasMore ? <Link href={pageHref(query, query.page + 1)}>Older opportunities →</Link> : <span />}
            </nav>
          ) : null}
        </>
      )}
    </PageFrame>
  );
}
