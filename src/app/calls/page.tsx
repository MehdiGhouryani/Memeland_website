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
    title: "Calls",
    description: "An overview of MEMELAND's published market calls.",
    path: "/calls",
    indexable: calls.items.length > 0,
  });
}

export default async function CallsPage() {
  const calls = await loadCalls();

  return (
    <PageFrame
      eyebrow="CALLS"
      title="Market ideas, with context."
      description="An introduction to MEMELAND's published market calls and trade ideas. Each idea should be considered in its own context."
    >
      {calls.items.length === 0 ? (
        <div className="panel max-w-2xl p-8 md:p-10">
          <h2 className="text-xl font-semibold">No public calls are published yet.</h2>
          <p className="muted mt-3 text-sm leading-7">Published calls will appear here when available.</p>
          <Link href="/projects" className="mt-6 inline-flex text-xs font-semibold text-[var(--accent)]">
            EXPLORE OPPORTUNITIES ↗
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {calls.items.map((call) => (
            <article key={call.slug} className="panel flex flex-col p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] text-[var(--accent)]">
                  {call.opportunity.symbol}
                </span>
                <time className="muted text-[10px]" dateTime={call.issuedAt}>
                  {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(call.issuedAt))}
                </time>
              </div>
              <h2 className="mt-5 text-xl font-semibold leading-snug">
                <Link href={"/calls/" + call.slug} className="transition-colors hover:text-[var(--accent)]">{call.title}</Link>
              </h2>
              <Link href={"/calls/" + call.slug} className="mt-6 text-xs font-semibold text-[var(--accent)]">VIEW CALL ↗</Link>
            </article>
          ))}
        </div>
      )}
    </PageFrame>
  );
}
