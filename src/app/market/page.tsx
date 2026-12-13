import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { getAlphaPlusCallSummaries, getPublishedCallSummaries } from "@/modules/content/public-call-dal";
import { getCurrentMember } from "@/lib/member-session";
import { publicCallListQuerySchema } from "@/modules/content/call-contracts";
import { CallAudienceTabs, CallDirectoryView, type MarketChannel } from "@/modules/calls/call-directory-view";

export const dynamic = "force-dynamic";

type SearchParams = {
  channel?: string;
  page?: string;
  symbol?: string;
  horizon?: string;
  riskLevel?: string;
};

function parseChannel(value: string | undefined): MarketChannel {
  return value === "ALPHA_PLUS" ? "ALPHA_PLUS" : "PUBLIC";
}

function parseCallQuery(params: SearchParams) {
  // Native GET forms submit unselected controls as empty strings.
  const parsed = publicCallListQuerySchema.safeParse({
    page: params.page ?? "1",
    pageSize: 24,
    symbol: params.symbol || undefined,
    horizon: params.horizon || undefined,
    riskLevel: params.riskLevel || undefined,
  });
  return {
    parsedQuery: parsed,
    query: parsed.success ? parsed.data : publicCallListQuerySchema.parse({ page: 1, pageSize: 24 }),
  };
}

function marketHref(
  query: ReturnType<typeof parseCallQuery>["query"],
  pageNumber: number,
  channel: MarketChannel,
  locale: SupportedLocale,
) {
  const params = new URLSearchParams();
  params.set("channel", channel);
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (query.symbol) params.set("symbol", query.symbol);
  if (query.horizon) params.set("horizon", query.horizon);
  if (query.riskLevel) params.set("riskLevel", query.riskLevel);
  return localizePathname("/market", locale) + "?" + params.toString();
}

function hasCallFilters(query: ReturnType<typeof parseCallQuery>["query"]) {
  return Boolean(query.symbol || query.horizon || query.riskLevel);
}

function marketCanonicalPath(query: ReturnType<typeof parseCallQuery>["query"]) {
  const params = new URLSearchParams();
  if (query.page > 1) params.set("page", String(query.page));
  if (query.symbol) params.set("symbol", query.symbol);
  if (query.horizon) params.set("horizon", query.horizon);
  if (query.riskLevel) params.set("riskLevel", query.riskLevel);
  const base = localizePathname("/market", "en");
  const search = params.toString();
  return search ? base + "?" + search : base;
}

type PageProps = { searchParams: Promise<SearchParams> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const channel = parseChannel(params.channel);
  const { parsedQuery, query } = parseCallQuery(params);
  const copy = getMessages(locale).calls;
  const validChannel = !params.channel || params.channel === "PUBLIC" || params.channel === "ALPHA_PLUS";

  if (channel === "ALPHA_PLUS") {
    return {
      title: copy.title + " | MemeLand",
      description: copy.description,
      robots: { index: false, follow: false },
    };
  }

  const calls = await getPublishedCallSummaries(query);
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: marketCanonicalPath(query),
    indexable: validChannel && parsedQuery.success && locale === "en" && !hasCallFilters(query) && query.page === 1 && calls.items.length > 0,
  });
}

export default async function MarketPage({ searchParams }: PageProps) {
  const [params, locale, member] = await Promise.all([searchParams, getRequestLocale(), getCurrentMember()]);
  const { query } = parseCallQuery(params);
  const channel = parseChannel(params.channel);
  const hasFilters = hasCallFilters(query);
  const memberState = !member ? "guest" : member.hasAlphaPlus ? "vip" : "member";
  const copy = getMessages(locale).calls;

  const publicCalls = channel === "PUBLIC"
    ? await getPublishedCallSummaries(query)
    : null;
  const alphaPlusCalls = channel === "ALPHA_PLUS" && member?.hasAlphaPlus
    ? await getAlphaPlusCallSummaries(query)
    : null;
  const activeCalls = channel === "PUBLIC" ? publicCalls : alphaPlusCalls;

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description} compact marketLayout
      languageSwitchLinks={{
        fa: marketHref(query, query.page, channel, "fa"),
        en: marketHref(query, query.page, channel, "en"),
      }}>
      <div className="market-controls">
        <CallAudienceTabs
          publicHref={marketHref(query, 1, "PUBLIC", locale)}
          alphaPlusHref={marketHref(query, 1, "ALPHA_PLUS", locale)}
          channel={channel}
          messages={copy}
        />
        <div className="call-tools">
          <details className="call-filter" key={marketHref(query, 1, channel, locale)}>
            <summary>
              <span className="call-filter__summary-icon" aria-hidden="true">
                <Image src="/brand/memeland-market-radar.webp" alt="" width={128} height={128} sizes="22px" loading="eager" unoptimized />
              </span>
              <span>{copy.filters}</span>
              {hasFilters ? <span className="call-filter__active sr-only">{copy.active}</span> : null}
              <span className="call-filter__chevron" aria-hidden="true">⌄</span>
            </summary>
            <form action={localizePathname("/market", locale)} method="get" className="call-filter__form">
              <input type="hidden" name="channel" value={channel} />
              <label>
                <span>{copy.tokenSymbol}</span>
                <input className="form-control" type="text" name="symbol" inputMode="text" autoCapitalize="characters"
                  placeholder={copy.symbolPlaceholder} defaultValue={query.symbol ?? ""} maxLength={24} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" dir="ltr" />
              </label>
              <label>
                <span>{copy.timeHorizon}</span>
                <select className="form-control" name="horizon" defaultValue={query.horizon ?? ""}>
                  <option value="">{copy.allHorizons}</option>
                  <option value="SHORT_TERM">{copy.shortTerm}</option>
                  <option value="MID_TERM">{copy.midTerm}</option>
                </select>
              </label>
              <label>
                <span>{copy.riskLevel}</span>
                <select className="form-control" name="riskLevel" defaultValue={query.riskLevel ?? ""}>
                  <option value="">{copy.allRiskLevels}</option>
                  <option value="LOW">{copy.low}</option>
                  <option value="MEDIUM">{copy.medium}</option>
                  <option value="HIGH">{copy.high}</option>
                  <option value="EXTREME">{copy.extreme}</option>
                </select>
              </label>
              <div className="call-filter__actions">
                <button type="submit" className="button-primary">{copy.applyFilters}</button>
                {hasFilters ? (
                  <Link href={localizePathname("/market", locale) + "?channel=" + channel} className="call-filter__clear">{copy.clear}</Link>
                ) : null}
              </div>
            </form>
          </details>
        </div>
        {hasFilters && (
          <div className="filter-selection">
            {query.symbol && <bdi dir="ltr">{query.symbol}</bdi>}
            {query.horizon && <span>{query.horizon === "SHORT_TERM" ? copy.shortTerm : copy.midTerm}</span>}
            {query.riskLevel && <span>{copy.riskLevel} · {copy.risks[query.riskLevel]}</span>}
            <Link href={localizePathname("/market", locale) + "?channel=" + channel}>{copy.clearFilters} ×</Link>
          </div>
        )}
      </div>

      <CallDirectoryView
        calls={publicCalls?.items ?? []}
        alphaPlusCalls={alphaPlusCalls?.items ?? []}
        memberState={memberState}
        filtered={hasFilters}
        locale={locale}
        messages={copy}
        channel={channel}
      />

      {activeCalls && (query.page > 1 || activeCalls.hasMore) ? (
        <nav className="call-pagination" aria-label={copy.pagination}>
          {query.page > 1
            ? <Link href={marketHref(query, query.page - 1, channel, locale)}>← {copy.newerCalls}</Link>
            : <span />}
          <span>{copy.page} {query.page}</span>
          {activeCalls.hasMore
            ? <Link href={marketHref(query, query.page + 1, channel, locale)}>{copy.olderCalls} →</Link>
            : <span />}
        </nav>
      ) : null}
    </PageFrame>
  );
}
