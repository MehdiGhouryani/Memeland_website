import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { env } from "@/lib/env";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedCallDetail } from "@/modules/content/public-call-dal";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };

async function loadCall(slug: string) {
  return getPublishedCallDetail({ slug });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const call = await loadCall(slug);
  if (!call) return { title: "Call not found | MEMELAND", robots: { index: false, follow: false } };
  return createPageMetadata({
    title: call.title,
    description: `${call.opportunity.symbol} setup #${call.setupNumber} · ${call.horizon.replaceAll("_", " ")}. Published trading setup with timestamped terms and event history.`,
    path: `/calls/${call.slug}`,
    indexable: true,
  });
}

export default async function PublicCallDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const call = await loadCall(slug);
  if (!call) notFound();
  const canonicalUrl = new URL(`/calls/${call.slug}`, env.APP_URL).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Report",
    "@id": `${canonicalUrl}#report`,
    headline: call.title,
    description: `${call.opportunity.symbol} trading setup #${call.setupNumber}`,
    datePublished: call.issuedAt,
    dateModified: call.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: call.author.displayName },
    publisher: { "@type": "Organization", name: "MEMELAND", url: env.APP_URL },
    inLanguage: "en",
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <PageFrame
        eyebrow="PUBLIC CALL / SIGNAL"
        title={call.title}
        description={`${call.opportunity.name} (${call.opportunity.symbol}) · Setup #${call.setupNumber} · ${call.horizon.replaceAll("_", " ")}.`}
      >
        <article className="mx-auto max-w-4xl">
          <div className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--line)] py-5 text-xs text-[var(--muted)]">
            <time dateTime={call.issuedAt}>Issued {new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(new Date(call.issuedAt))} UTC</time>
            <span>By {call.author.displayName}</span>
            <span>{call.deliveryType.replaceAll("_", " ")}</span>
            <span>Risk: {call.riskLevel}</span>
          </div>

          <section className="panel p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">TOKEN IDENTITY</p>
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px]">{call.opportunity.chainId}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-baseline gap-4">
              <h2 className="text-3xl font-semibold tracking-tight">{call.opportunity.symbol}</h2>
              <span className="muted text-xs">Opportunity · Setup #{call.setupNumber}</span>
            </div>
            <code className="mt-3 block break-all rounded-lg border border-[var(--line)] bg-[#090d12] p-3 text-xs">{call.opportunity.contractAddress}</code>
            {call.opportunity.slug ? <Link href={`/projects/${call.opportunity.slug}`} className="text-link mt-5 inline-flex">VIEW OPPORTUNITY PROFILE ↗</Link> : null}
          </section>

          <section className="mt-12">
            <p className="eyebrow mb-4">ORIGINAL THESIS</p>
            <p className="text-base leading-8 text-[var(--text)] whitespace-pre-wrap">{call.thesis}</p>
          </section>

          <section className="panel mt-10 p-6 md:p-8">
            <p className="eyebrow">ORIGINAL PRICE PLAN</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div><p className="muted text-[10px]">ENTRY RANGE · {call.quoteSymbol}</p><p className="mt-2 font-mono text-lg">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p></div>
              <div><p className="muted text-[10px]">INVALIDATION PRICE · {call.quoteSymbol}</p><p className="mt-2 font-mono text-lg">{call.invalidationPrice ?? "Not specified"}</p></div>
            </div>
            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="muted text-[10px]">INVALIDATION CONDITION</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{call.invalidationRule}</p>
            </div>
            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="muted text-[10px]">TARGET LEVELS · {call.quoteSymbol}</p>
              <ol className="mt-3 space-y-3">
                {call.targetLevels.map((target, index) => (
                  <li key={index} className="flex items-center justify-between gap-4 text-sm">
                    <span>{target.label}</span>
                    <code>{target.price}</code>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {call.events.length > 0 ? (
            <section className="mt-14 border-t border-[var(--line)] pt-9">
              <p className="eyebrow mb-3">APPEND-ONLY LIVE ACTIVITY</p>
              <h2 className="section-title text-3xl">Setup timeline</h2>
              <ol className="mt-8 space-y-8">
                {call.events.map((event, index) => (
                  <li key={`${event.occurredAt}-${index}`} className="border-l border-[var(--accent)]/40 pl-6">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <time dateTime={event.occurredAt}>{new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(new Date(event.occurredAt))} UTC</time>
                      <span>{event.eventType.replaceAll("_", " ")}</span>
                      <span>By {event.author.displayName}</span>
                    </div>
                    <RichTextRenderer document={event.body} className="article-copy mt-4 space-y-4 text-sm leading-7" />
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {call.sources.length > 0 ? (
            <section className="mt-14 border-t border-[var(--line)] pt-8">
              <h2 className="section-title text-2xl">Sources and evidence</h2>
              <ol className="mt-6 space-y-4">
                {call.sources.map((source, index) => (
                  <li key={source.canonicalUrl} className="flex gap-4 text-sm">
                    <span className="muted">{index + 1}.</span>
                    <div className="min-w-0">
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)] hover:underline">{source.title}</a>
                      {source.publisher ? <p className="muted mt-1 text-xs">{source.publisher}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <aside className="panel mt-14 p-6">
            <p className="eyebrow">RISK & PERFORMANCE NOTE</p>
            <p className="muted mt-3 text-xs leading-6">
              This is a timestamped trading setup, not an assurance of execution or profit. DEX tokens can be volatile, illiquid or subject to contract and liquidity risks. Price targets and quoted market highs are not proof of realised member returns. This content is informational and is not investment advice.
            </p>
          </aside>
        </article>
      </PageFrame>
    </>
  );
}
