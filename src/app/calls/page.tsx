import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { getAlphaPlusCallSummaries, getPublishedCallSummaries } from "@/modules/content/public-call-dal";
import { getCurrentMember } from "@/lib/member-session";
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

  return parsed.success ? parsed.data : publicCallListQuerySchema.parse({ page: 1, pageSize: 24 });
}

function pageHref(query: ReturnType<typeof parseCallQuery>, pageNumber: number, locale: SupportedLocale) {
  const params = new URLSearchParams();
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.symbol) params.set("symbol", query.symbol);
  if (query.horizon) params.set("horizon", query.horizon);
  if (query.riskLevel) params.set("riskLevel", query.riskLevel);
  const search = params.toString();
  const base = localizePathname("/calls", locale);
  return search ? base + "?" + search : base;
}

type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const query = parseCallQuery(params);
  const calls = await getPublishedCallSummaries(query);
  const copy = getMessages(locale).calls;
  const hasFilters = Boolean(query.symbol || query.horizon || query.riskLevel);

  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: localizePathname("/calls", locale),
    indexable: !hasFilters && query.page === 1 && calls.items.length > 0,
  });
}

export default async function CallsPage({ searchParams }: PageProps) {
  const [params, locale, member] = await Promise.all([searchParams, getRequestLocale(), getCurrentMember()]);
  const query = parseCallQuery(params);
  const [calls, alphaPlusCalls] = await Promise.all([
    getPublishedCallSummaries(query),
    member?.hasAlphaPlus ? getAlphaPlusCallSummaries(query) : Promise.resolve(null),
  ]);
  const hasFilters = Boolean(query.symbol || query.horizon || query.riskLevel);
  const memberState = !member ? "guest" : member.hasAlphaPlus ? "vip" : "member";
  const copy = getMessages(locale).calls;
  const callsPath = localizePathname("/calls", locale);

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <div className="call-tools">
        <details className="call-filter" open={hasFilters}>
          <summary>
            <span className="call-filter__summary-icon" aria-hidden="true">⌁</span>
            <span>{copy.filters}</span>
            {hasFilters ? <span className="call-filter__active">{copy.active}</span> : null}
            <span className="call-filter__chevron" aria-hidden="true">⌄</span>
          </summary>
          <form action={callsPath} method="get" className="call-filter__form">
            <label>
              <span>{copy.tokenSymbol}</span>
              <input type="text" name="symbol" inputMode="text" autoCapitalize="characters"
                placeholder={copy.symbolPlaceholder} defaultValue={query.symbol ?? ""} maxLength={24} dir="ltr" />
            </label>
            <label>
              <span>{copy.timeHorizon}</span>
              <select name="horizon" defaultValue={query.horizon ?? ""}>
                <option value="">{copy.allHorizons}</option>
                <option value="SHORT_TERM">{copy.shortTerm}</option>
                <option value="MID_TERM">{copy.midTerm}</option>
              </select>
            </label>
            <label>
              <span>{copy.riskLevel}</span>
              <select name="riskLevel" defaultValue={query.riskLevel ?? ""}>
                <option value="">{copy.allRiskLevels}</option>
                <option value="LOW">{copy.low}</option>
                <option value="MEDIUM">{copy.medium}</option>
                <option value="HIGH">{copy.high}</option>
                <option value="EXTREME">{copy.extreme}</option>
              </select>
            </label>
            <div className="call-filter__actions">
              <button type="submit" className="button-primary">{copy.applyFilters}</button>
              {hasFilters ? <Link href={callsPath} className="call-filter__clear">{copy.clear}</Link> : null}
            </div>
          </form>
        </details>
      </div>

      <CallDirectoryView
        calls={calls.items}
        alphaPlusCalls={alphaPlusCalls?.items ?? []}
        memberState={memberState}
        filtered={hasFilters}
        locale={locale}
        messages={copy}
      />

      {(query.page > 1 || calls.hasMore) ? (
        <nav className="call-pagination" aria-label={copy.pagination}>
          {query.page > 1 ? <Link href={pageHref(query, query.page - 1, locale)}>← {copy.newerCalls}</Link> : <span />}
          <span>{copy.page} {query.page}</span>
          {calls.hasMore ? <Link href={pageHref(query, query.page + 1, locale)}>{copy.olderCalls} →</Link> : <span />}
        </nav>
      ) : null}
    </PageFrame>
  );
}
