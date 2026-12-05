"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/i18n/format";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import type { CallsMessages } from "@/lib/i18n/messages";
import type { PublicCallSummary } from "@/modules/content/public-call-dal";

type Audience = "public" | "alpha-plus";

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
      <div className="call-card__metadata">
        <span>{horizon}</span><span aria-hidden="true">·</span><span>{delivery}</span>
        <span aria-hidden="true">·</span>
        <span className={"call-card__risk call-card__risk--" + call.riskLevel.toLowerCase()}>
          {messages.risks[call.riskLevel]} {messages.riskSuffix}
        </span>
      </div>
      <div className="call-card__footer">
        <time dateTime={call.issuedAt}>{formatDate(locale, call.issuedAt)} UTC</time>
        <Link href={callHref} className="call-card__action">{messages.viewSetup} <span aria-hidden="true">↗</span></Link>
      </div>
    </article>
  );
}

function PublicCalls({ calls, filtered, locale, messages }: {
  calls: PublicCallSummary[]; filtered: boolean; locale: SupportedLocale; messages: CallsMessages;
}) {
  if (calls.length === 0) {
    return (
      <div className="call-empty panel">
        <p className="eyebrow">{messages.publicEyebrow}</p>
        <h2>{filtered ? messages.noFilteredCalls : messages.noCalls}</h2>
        <p className="muted">{filtered ? messages.tryDifferentFilters : messages.reviewedCallsWillAppear}</p>
        {filtered
          ? <Link href={localizePathname("/calls", locale)} className="button-secondary">{messages.clearFilters}</Link>
          : <Link href={localizePathname("/projects", locale)} className="button-secondary">{messages.exploreOpportunities} <span aria-hidden="true">↗</span></Link>}
      </div>
    );
  }

  return (
    <div className="call-groups">
      {groupCallsByIssueDay(calls).map(([day, dayCalls]) => (
        <section className="call-day-group" key={day} aria-label={messages.publicCalls + " · " + formatDate(locale, day, { dateStyle: "long" })}>
          <div className="call-day-divider"><time dateTime={day}>{formatDate(locale, day, { dateStyle: "long" })}</time></div>
          <div className="call-card-grid">
            {dayCalls.map((call) => <PublicCallCard key={call.slug} call={call} locale={locale} messages={messages} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CallDirectoryView({ calls, filtered = false, locale, messages }: {
  calls: PublicCallSummary[]; filtered?: boolean; locale: SupportedLocale; messages: CallsMessages;
}) {
  const [audience, setAudience] = useState<Audience>("public");

  return (
    <section className="call-directory" aria-label={messages.audience}>
      <div className="call-audience-switch" role="group" aria-label={messages.audience}>
        <button type="button" id="calls-public-tab" aria-pressed={audience === "public"}
          aria-controls="public-calls-panel" className="call-audience-switch__tab"
          onClick={() => setAudience("public")}>{messages.public}</button>
        <button type="button" id="calls-alpha-plus-tab" aria-pressed={audience === "alpha-plus"}
          aria-controls="alpha-plus-panel" className="call-audience-switch__tab"
          onClick={() => setAudience("alpha-plus")}>{messages.alphaPlus}</button>
      </div>
      <div id="public-calls-panel" aria-label={messages.publicCalls} hidden={audience !== "public"}>
        <PublicCalls calls={calls} filtered={filtered} locale={locale} messages={messages} />
      </div>
      <section className="call-locked-panel panel" id="alpha-plus-panel"
        aria-label={messages.alphaPlus} hidden={audience !== "alpha-plus"}>
        <div className="call-locked-panel__icon" aria-hidden="true">M+</div>
        <div className="call-locked-panel__copy">
          <p className="eyebrow">ALPHA PLUS</p>
          <h2>{messages.memberOnly}</h2>
          <p>{messages.alphaPlusDescription}</p>
          <span className="call-locked-panel__note"><span aria-hidden="true">◈</span> {messages.privateAnalysis}</span>
        </div>
        <span className="call-locked-panel__lock" aria-hidden="true">⌑</span>
      </section>
    </section>
  );
}
