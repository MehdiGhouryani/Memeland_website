import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";

export const dynamic = "force-dynamic";

async function loadCalls() {
  return getPublishedCallSummaries({ page: 1, pageSize: 24 });
}

export async function generateMetadata(): Promise<Metadata> {
  const calls = await loadCalls();
  return createPageMetadata({
    title: "Calls & Setups",
    description: "Published MEMELAND trading setups with original issue times, entries, targets, invalidation and live event history.",
    path: "/calls",
    indexable: calls.items.length > 0,
  });
}

export default async function CallsPage() {
  const calls = await loadCalls();
  return (
    <PageFrame
      eyebrow="CALLS & SETUPS"
      title="A ticker is not a trade plan."
      description="Every published setup has its own timestamp, entry logic, target levels, invalidation and risk label. A single token can have multiple independent setups."
    >
      {calls.items.length === 0 ? (
        <div className="panel p-8 md:p-12">
          <p className="eyebrow">PUBLIC CALL HISTORY</p>
          <h2 className="mt-5 text-2xl">No public calls are published here yet.</h2>
          <p className="muted mt-4 max-w-2xl text-sm leading-7">
            Calls appear only after an independent review and an explicit issue event. Private Alpha Plus calls are never included in this public archive. Price movement is not represented as a member return.
          </p>
          <Link href="/projects" className="button-primary mt-8 inline-flex">EXPLORE OPPORTUNITIES ↗</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {calls.items.map((call) => (
              <article key={call.slug} className="panel flex h-full flex-col p-7 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] text-[var(--accent)]">{call.opportunity.symbol}</span>
                  <span className="muted text-[10px]">{call.horizon.replaceAll("_", " ")} · Setup #{call.setupNumber}</span>
                </div>
                <p className="muted mt-5 text-[10px]">{call.opportunity.chainId} · {call.deliveryType.replaceAll("_", " ")}</p>
                <h2 className="mt-3 text-xl font-semibold leading-snug">
                  <Link href={`/calls/${call.slug}`} className="transition-colors hover:text-[var(--accent)]">{call.title}</Link>
                </h2>
                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[var(--line)] py-4">
                  <div><p className="muted text-[10px]">ENTRY RANGE · {call.quoteSymbol}</p><p className="mt-1 font-mono text-sm">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p></div>
                  <div><p className="muted text-[10px]">RISK</p><p className="mt-1 text-sm">{call.riskLevel}</p></div>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                  <time className="muted text-[10px]" dateTime={call.issuedAt}>{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(call.issuedAt))}</time>
                  <Link href={`/calls/${call.slug}`} className="text-link">VIEW SETUP ↗</Link>
                </div>
              </article>
            ))}
          </div>
          <p className="muted mt-8 text-xs">Only public, independently approved and issued setups appear here. Alpha Plus records are excluded.</p>
        </>
      )}
      <aside className="panel mt-8 p-6">
        <p className="eyebrow">RISK NOTE</p>
        <p className="muted mt-3 text-xs leading-6">
          Newly launched tokens and DEX positions can be extremely volatile or illiquid. A quoted price does not prove a setup was executable or that a member achieved the same result.
        </p>
      </aside>
    </PageFrame>
  );
}
