import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";
import { publicCallListQuerySchema } from "@/modules/content/call-contracts";
import { CallDirectoryView } from "@/modules/calls/call-directory-view";

export const dynamic = "force-dynamic";

type SearchParams = {
  page?: string;
  symbol?: string;
  horizon?: string;
  riskLevel?: string;
};

function parseCallQuery(params: SearchParams) {
  const parsed = publicCallListQuerySchema.safeParse({
    page: params.page ?? "1",
    pageSize: 24,
    symbol: params.symbol,
    horizon: params.horizon,
    riskLevel: params.riskLevel,
  });

  return parsed.success
    ? parsed.data
    : publicCallListQuerySchema.parse({ page: 1, pageSize: 24 });
}

function pageHref(
  query: ReturnType<typeof parseCallQuery>,
  pageNumber: number,
) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.symbol) params.set("symbol", query.symbol);
  if (query.horizon) params.set("horizon", query.horizon);
  if (query.riskLevel) params.set("riskLevel", query.riskLevel);
  const search = params.toString();
  return search ? "/calls?" + search : "/calls";
}

type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = parseCallQuery(params);
  const calls = await getPublishedCallSummaries(query);
  const hasFilters = Boolean(query.symbol || query.horizon || query.riskLevel);

  return createPageMetadata({
    title: "Calls",
    description: "Explore MEMELAND's published market setups, original terms and timestamped context.",
    path: "/calls",
    indexable: !hasFilters && query.page === 1 && calls.items.length > 0,
  });
}

export default async function CallsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = parseCallQuery(params);
  const calls = await getPublishedCallSummaries(query);
  const hasFilters = Boolean(query.symbol || query.horizon || query.riskLevel);

  return (
    <PageFrame
      eyebrow="CALLS & SETUPS"
      title="Market ideas, with context."
      description="Explore published MEMELAND setups and their original trading terms. Each Call has its own timestamp, risk context and invalidation condition."
    >
      <div className="call-tools">
        <details className="call-filter" open={hasFilters}>
          <summary>
            <span className="call-filter__summary-icon" aria-hidden="true">⌁</span>
            <span>Filters</span>
            {hasFilters ? <span className="call-filter__active">Active</span> : null}
            <span className="call-filter__chevron" aria-hidden="true">⌄</span>
          </summary>
          <form action="/calls" method="get" className="call-filter__form">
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
            <label>
              <span>Time horizon</span>
              <select name="horizon" defaultValue={query.horizon ?? ""}>
                <option value="">All horizons</option>
                <option value="SHORT_TERM">Short term</option>
                <option value="MID_TERM">Mid term</option>
              </select>
            </label>
            <label>
              <span>Risk level</span>
              <select name="riskLevel" defaultValue={query.riskLevel ?? ""}>
                <option value="">All risk levels</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="EXTREME">Extreme</option>
              </select>
            </label>
            <div className="call-filter__actions">
              <button type="submit" className="button-primary">Apply filters</button>
              {hasFilters ? <Link href="/calls" className="call-filter__clear">Clear</Link> : null}
            </div>
          </form>
        </details>
      </div>

      <CallDirectoryView calls={calls.items} filtered={hasFilters} />

      {(query.page > 1 || calls.hasMore) ? (
        <nav className="call-pagination" aria-label="Call pagination">
          {query.page > 1 ? (
            <Link href={pageHref(query, query.page - 1)}>← Newer Calls</Link>
          ) : <span />}
          <span>Page {query.page}</span>
          {calls.hasMore ? (
            <Link href={pageHref(query, query.page + 1)}>Older Calls →</Link>
          ) : <span />}
        </nav>
      ) : null}
    </PageFrame>
  );
}
