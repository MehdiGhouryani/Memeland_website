"use client";

import Link from "next/link";
import { useState } from "react";
import type { PublicCallSummary } from "@/modules/content/public-call-dal";

type Audience = "public" | "alpha-plus";

function formatDay(day: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(day + "T12:00:00Z"));
}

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

function PublicCallCard({ call }: { call: PublicCallSummary }) {
  const horizon = call.horizon === "SHORT_TERM" ? "Short term" : "Mid term";
  const delivery = call.deliveryType === "COMMUNITY_CALL" ? "Community call" : "Personal analysis";

  return (
    <article className="call-card">
      <div className="call-card__topline">
        <span className="call-card__asset">{call.opportunity.symbol} / {call.quoteSymbol}</span>
        <span className="call-card__setup">Setup #{call.setupNumber}</span>
      </div>
      <p className="call-card__opportunity">{call.opportunity.name} · {call.opportunity.chainId}</p>
      <h3 className="call-card__title">
        <Link href={"/calls/" + call.slug}>{call.title}</Link>
      </h3>
      <div className="call-card__metadata">
        <span>{horizon}</span>
        <span aria-hidden="true">·</span>
        <span>{delivery}</span>
        <span aria-hidden="true">·</span>
        <span className={"call-card__risk call-card__risk--" + call.riskLevel.toLowerCase()}>
          {call.riskLevel.toLowerCase()} risk
        </span>
      </div>
      <div className="call-card__footer">
        <time dateTime={call.issuedAt}>
          {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" })
            .format(new Date(call.issuedAt))} UTC
        </time>
        <Link href={"/calls/" + call.slug} className="call-card__action">
          View setup <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}

function PublicCalls({ calls, filtered }: { calls: PublicCallSummary[]; filtered: boolean }) {
  if (calls.length === 0) {
    return (
      <div className="call-empty panel">
        <p className="eyebrow">PUBLIC CALLS</p>
        <h2>{filtered ? "No public Calls match these filters." : "No public calls are published yet."}</h2>
        <p className="muted">
          {filtered
            ? "Try a different symbol, time horizon or risk level."
            : "Published and independently reviewed setups will appear here when available."}
        </p>
        {filtered ? (
          <Link href="/calls" className="button-secondary">Clear filters</Link>
        ) : (
          <Link href="/projects" className="button-secondary">
            Explore opportunities <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="call-groups">
      {groupCallsByIssueDay(calls).map(([day, dayCalls]) => (
        <section className="call-day-group" key={day} aria-label={"Calls issued " + formatDay(day)}>
          <div className="call-day-divider">
            <time dateTime={day}>{formatDay(day)}</time>
          </div>
          <div className="call-card-grid">
            {dayCalls.map((call) => <PublicCallCard key={call.slug} call={call} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CallDirectoryView({ calls, filtered = false }: { calls: PublicCallSummary[]; filtered?: boolean }) {
  const [audience, setAudience] = useState<Audience>("public");

  return (
    <section className="call-directory" aria-label="Call audience and published setups">
      <div className="call-audience-switch" role="group" aria-label="Choose Call audience">
        <button
          type="button"
          id="calls-public-tab"
          aria-pressed={audience === "public"}
          aria-controls="public-calls-panel"
          className="call-audience-switch__tab"
          onClick={() => setAudience("public")}
        >
          Public
        </button>
        <button
          type="button"
          role="tab"
          id="calls-alpha-plus-tab"
          aria-pressed={audience === "alpha-plus"}
          aria-controls="alpha-plus-panel"
          className="call-audience-switch__tab"
          onClick={() => setAudience("alpha-plus")}
        >
          Alpha Plus
        </button>
      </div>

      <div id="public-calls-panel" aria-label="Public Calls" hidden={audience !== "public"}>
        <PublicCalls calls={calls} filtered={filtered} />
      </div>

      <section
        className="call-locked-panel panel"
        id="alpha-plus-panel"
        aria-label="Alpha Plus access information"
        hidden={audience !== "alpha-plus"}
      >
        <div className="call-locked-panel__icon" aria-hidden="true">M+</div>
        <div className="call-locked-panel__copy">
          <p className="eyebrow">ALPHA PLUS</p>
          <h2>Member-only analysis</h2>
          <p>
            Alpha Plus content is private and is not included in the public Calls list.
            Membership plans and website access details have not been published here yet.
          </p>
          <span className="call-locked-panel__note">
            <span aria-hidden="true">◈</span> Private analysis remains protected.
          </span>
        </div>
        <span className="call-locked-panel__lock" aria-hidden="true">⌑</span>
      </section>
    </section>
  );
}
