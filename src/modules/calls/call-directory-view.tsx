import Link from "next/link";
import { BrandEmptyState } from "@/components/brand-empty-state";
import { BrandMark } from "@/components/brand-mark";
import { formatDate } from "@/lib/i18n/format";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import type { CallsMessages } from "@/lib/i18n/messages";
import type { PublicCallSummary } from "@/modules/content/public-call-dal";

export type MarketChannel = "PUBLIC" | "ALPHA_PLUS";

function groupCallsByIssueDay(calls: PublicCallSummary[]) {
  const groups = new Map<string, PublicCallSummary[]>();
  for (const call of calls) {
    const day = call.issuedAt.slice(0, 10);
    const group = groups.get(day) ?? [];
    group.push(call);
    groups.set(day, group);
  }
  return Array.from(groups.entries());
}

function PublicCallCard({ call, locale, messages }: {
  call: PublicCallSummary; locale: SupportedLocale; messages: CallsMessages;
}) {
  const horizon = call.horizon === "SHORT_TERM" ? messages.horizons.short : messages.horizons.mid;
  const delivery = call.deliveryType === "COMMUNITY_CALL"
    ? messages.deliveryTypes.community : messages.deliveryTypes.personal;
  const callHref = localizePathname("/calls/" + call.slug, locale);

  return (
    <article className="call-card">
      <div className="call-card__topline">
        <span className="call-card__asset" dir="ltr">{call.opportunity.symbol} / {call.quoteSymbol}</span>
        <span className="call-card__setup">{messages.setup} #{call.setupNumber}</span>
      </div>
      <p className="call-card__opportunity">{call.opportunity.name} · <bdi dir="ltr">{call.opportunity.chainId}</bdi></p>
      <h3 className="call-card__title"><Link href={callHref}>{call.title}</Link></h3>
      <div className="call-card__entry">
        <span className="call-card__entry-label">{messages.cardEntryRange} · {call.quoteSymbol}</span>
        <bdi className="call-card__entry-value" dir="ltr">
          {call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}
        </bdi>
      </div>
      <div className="call-card__metadata">
        <span>{horizon}</span><span aria-hidden="true">·</span><span>{delivery}</span>
        <span aria-hidden="true">·</span>
        <span className={"call-card__risk call-card__risk--" + call.riskLevel.toLowerCase()}>
          {messages.risks[call.riskLevel]} {messages.riskSuffix}
        </span>
      </div>
      <div className="call-card__footer">
        <time dateTime={call.issuedAt}>{formatDate(locale, call.issuedAt)} UTC</time>
        <span className="call-card__action" aria-hidden="true">{messages.viewSetup} ↗</span>
      </div>
    </article>
  );
}

function PublicCalls({ calls, filtered, locale, messages, audience = "public" }: {
  calls: PublicCallSummary[];
  filtered: boolean;
  locale: SupportedLocale;
  messages: CallsMessages;
  audience?: "public" | "alphaPlus";
}) {
  if (calls.length === 0) {
    return (
      <BrandEmptyState
        eyebrow={audience === "public" ? messages.publicEyebrow : messages.alphaPlusEyebrow}
        title={filtered ? messages.noFilteredCalls : audience === "alphaPlus" ? messages.noAlphaPlusCalls : messages.noCalls}
        description={filtered ? messages.tryDifferentFilters : audience === "alphaPlus" ? messages.noAlphaPlusDescription : messages.reviewedCallsWillAppear}
        action={audience === "public" ? (filtered
          ? <Link href={localizePathname("/market", locale) + "?channel=PUBLIC"} className="button-secondary">{messages.clearFilters}</Link>
          : <Link href={localizePathname("/projects", locale)} className="button-secondary">{messages.exploreOpportunities} <span aria-hidden="true">↗</span></Link>) : undefined}
      />
    );
  }

  return (
    <div className="call-groups">
      {groupCallsByIssueDay(calls).map(([day, dayCalls]) => (
        <section className="call-day-group" key={day} aria-label={(audience === "alphaPlus" ? messages.alphaPlus : messages.publicCalls) + " · " + formatDate(locale, day, { dateStyle: "long" })}>
          <div className="call-day-divider"><time dateTime={day}>{formatDate(locale, day, { dateStyle: "long" })}</time></div>
          <div className={"call-card-grid" + (dayCalls.length === 1 ? " call-card-grid--single" : "")}>
            {dayCalls.map((call) => <PublicCallCard key={call.slug} call={call} locale={locale} messages={messages} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CallAudienceTabs({ publicHref, alphaPlusHref, channel, messages }: {
  publicHref: string;
  alphaPlusHref: string;
  channel: MarketChannel;
  messages: CallsMessages;
}) {
  return (
    <nav className="call-audience-switch" aria-label={messages.audience}>
      <Link href={publicHref} className="call-audience-switch__tab"
        aria-current={channel === "PUBLIC" ? "page" : undefined}>{messages.public}</Link>
      <Link href={alphaPlusHref} className="call-audience-switch__tab"
        aria-current={channel === "ALPHA_PLUS" ? "page" : undefined}>{messages.alphaPlus}</Link>
    </nav>
  );
}

export function CallDirectoryView({ calls, alphaPlusCalls, filtered = false, locale, messages, memberState, channel }: {
  calls: PublicCallSummary[];
  alphaPlusCalls: PublicCallSummary[];
  filtered?: boolean;
  locale: SupportedLocale;
  messages: CallsMessages;
  memberState: "guest" | "member" | "vip";
  channel: MarketChannel;
}) {

  return (
    <section className="call-directory" aria-label={messages.audience}>
      {channel === "PUBLIC" ? (
        <div id="public-calls-panel" aria-label={messages.publicCalls}>
          <PublicCalls calls={calls} filtered={filtered} locale={locale} messages={messages} />
        </div>
      ) : (
        <div id="alpha-plus-panel" aria-label={messages.alphaPlus}>
          {memberState === "vip" ? (
            <PublicCalls calls={alphaPlusCalls} filtered={filtered} locale={locale} messages={messages} audience="alphaPlus" />
          ) : (
            <section className="call-locked-panel panel">
              <BrandMark className="call-locked-panel__icon" />
              <div className="call-locked-panel__copy">
                <p className="eyebrow">{messages.alphaPlusEyebrow}</p>
                <h2>{messages.memberOnly}</h2>
                <p>{messages.alphaPlusDescription}</p>
                <span className="call-locked-panel__note"><span aria-hidden="true">◈</span> {messages.privateAnalysis}</span>
                {memberState === "guest" ? (
                  <Link href={localizePathname("/member/login", locale)} className="call-card__action mt-5 inline-flex">
                    {messages.signInForVip} <span aria-hidden="true">↗</span>
                  </Link>
                ) : (
                  <p className="muted mt-4 text-xs leading-6">{messages.memberWithoutVip}</p>
                )}
              </div>
              <span className="call-locked-panel__lock" aria-hidden="true">⌑</span>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
