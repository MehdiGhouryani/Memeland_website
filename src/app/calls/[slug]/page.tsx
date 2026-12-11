import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname } from "@/lib/i18n/locales";
import { getRequestLocale } from "@/lib/i18n/request";
import { getCurrentMember } from "@/lib/member-session";
import { createPageMetadata } from "@/lib/metadata";
import {
  getAlphaPlusCallDetail,
  getPublishedCallDetail,
} from "@/modules/content/public-call-dal";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };

async function loadCall(slug: string) {
  const publicCall = await getPublishedCallDetail({ slug });
  if (publicCall) return { call: publicCall, isAlphaPlus: false };

  const member = await getCurrentMember();
  if (!member?.hasAlphaPlus) return null;
  const privateCall = await getAlphaPlusCallDetail({ slug });
  return privateCall ? { call: privateCall, isAlphaPlus: true } : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const result = await loadCall(slug);
  const copy = getMessages(locale).calls;
  if (!result) {
    return { title: copy.callNotFound, robots: { index: false, follow: false } };
  }

  const { call, isAlphaPlus } = result;
  if (isAlphaPlus) {
    return {
      title: call.title,
      robots: { index: false, follow: false },
    };
  }

  return createPageMetadata({
    title: call.title,
    description: `${call.opportunity.name} (${call.opportunity.symbol}) · ${copy.setup} #${call.setupNumber}.`,
    path: localizePathname("/calls/" + call.slug, "en"),
    indexable: locale === "en",
  });
}

export default async function PublicCallDetailPage({ params }: PageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const result = await loadCall(slug);
  if (!result) notFound();

  const { call, isAlphaPlus } = result;
  const copy = getMessages(locale).calls;
  const canonicalPath = localizePathname("/calls/" + call.slug, "en");
  const canonicalUrl = new URL(canonicalPath, env.APP_URL).toString();
  const deliveryType = call.deliveryType === "COMMUNITY_CALL"
    ? copy.deliveryTypes.community : copy.deliveryTypes.personal;
  const horizon = call.horizon === "SHORT_TERM" ? copy.horizons.short : copy.horizons.mid;
  const eventLabel = (eventType: string) => copy.events[eventType as keyof typeof copy.events] ?? eventType.replaceAll("_", " ");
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
    publisher: { "@type": "Organization", name: "MemeLand", url: env.APP_URL },
    inLanguage: "en",
  };

  return (
    <>
      {!isAlphaPlus ? <JsonLd data={structuredData} /> : null}
      <PageFrame
        locale={locale}
        eyebrow={isAlphaPlus ? copy.alphaPlusSignal : copy.publicSignal}
        title={call.title}
        description={`${call.opportunity.name} (${call.opportunity.symbol}) · ${copy.setup} #${call.setupNumber} · ${horizon}.`}
        compact
      >
        <article className="call-detail mx-auto max-w-4xl">
          {isAlphaPlus ? (
            <p className="mb-5 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/5 px-4 py-3 text-xs text-[var(--accent)]">
              {copy.alphaPlusEyebrow}
            </p>
          ) : null}
          <div className="call-detail__meta mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--line)] py-5 text-xs text-[var(--muted)]">
            <time dateTime={call.issuedAt}>{copy.issued}: {formatDate(locale, call.issuedAt, { dateStyle: "long", timeStyle: "short" })} UTC</time>
            <span>{copy.by} {call.author.displayName}</span>
            <span>{deliveryType}</span>
            <span>{copy.riskLevelLabel}: {copy.risks[call.riskLevel]}</span>
            <span>{horizon}</span>
          </div>

          <section className="panel p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">{copy.tokenIdentity}</p>
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px]" dir="ltr">{call.opportunity.chainId}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-baseline gap-4">
              <h2 className="text-3xl font-semibold tracking-tight" dir="ltr">{call.opportunity.symbol}</h2>
              <span className="muted text-xs">{copy.opportunity} · {copy.setup} #{call.setupNumber}</span>
            </div>
            <code dir="ltr" className="mt-3 block break-all rounded-lg border border-[var(--line)] bg-[var(--code-background)] p-3 text-xs">{call.opportunity.contractAddress}</code>
            {call.opportunity.slug ? (
              <Link href={localizePathname("/projects/" + call.opportunity.slug, locale)} className="text-link mt-5 inline-flex">
                {copy.viewOpportunity} ↗
              </Link>
            ) : null}
          </section>

          <section className="call-detail__thesis mt-12" lang="en" dir="ltr">
            <p className="eyebrow mb-4">{copy.originalThesis}</p>
            <p className="call-detail__prose text-base leading-8 text-[var(--text)] whitespace-pre-wrap">{call.thesis}</p>
          </section>

          <section className="call-detail__price-plan panel mt-10 p-6 md:p-8">
            <p className="eyebrow">{copy.originalPricePlan}</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="muted text-[10px]">{copy.entryRange} · {call.quoteSymbol}</p>
                <p className="call-detail__numeric mt-2 text-lg font-numeric" dir="ltr">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p>
              </div>
              <div>
                <p className="muted text-[10px]">{copy.invalidationPrice} · {call.quoteSymbol}</p>
                <p className="call-detail__numeric mt-2 text-lg font-numeric" dir="ltr">{call.invalidationPrice ?? copy.notSpecified}</p>
              </div>
            </div>
            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="muted text-[10px]">{copy.invalidationCondition}</p>
              <p className="call-detail__prose mt-2 whitespace-pre-wrap text-sm leading-6" lang="en" dir="ltr">{call.invalidationRule}</p>
            </div>
            <div className="mt-6 border-t border-[var(--line)] pt-5">
              <p className="muted text-[10px]">{copy.targetLevels} · {call.quoteSymbol}</p>
              <ol className="call-detail__targets mt-3 space-y-3">
                {call.targetLevels.map((target, index) => (
                  <li key={index} className="call-detail__target-row flex min-w-0 items-center justify-between gap-4 text-sm">
                    <span className="call-detail__target-label min-w-0" lang="en" dir="ltr">{target.label}</span>
                    <code dir="ltr" className="call-detail__target-price font-numeric">{target.price}</code>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {call.events.length > 0 ? (
            <section className="call-detail__timeline mt-14 border-t border-[var(--line)] pt-9">
              <p className="eyebrow mb-3">{copy.liveActivity}</p>
              <h2 className="section-title text-3xl">{copy.setupTimeline}</h2>
              <ol className="mt-8 space-y-8">
                {call.events.map((event, index) => (
                  <li key={`${event.occurredAt}-${index}`} className="border-s border-[var(--accent)]/40 ps-6">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <time dateTime={event.occurredAt}>{formatDate(locale, event.occurredAt, { dateStyle: "long", timeStyle: "short" })} UTC</time>
                      <span>{eventLabel(event.eventType)}</span>
                      <span>{copy.by} {event.author.displayName}</span>
                    </div>
                    <div className="call-detail__event-body min-w-0" lang="en" dir="ltr">
                      <RichTextRenderer document={event.body} className="article-copy mt-4 space-y-4 text-sm leading-7" />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {call.sources.length > 0 ? (
            <section className="call-detail__sources mt-14 border-t border-[var(--line)] pt-8">
              <h2 className="section-title text-2xl">{copy.sourcesEvidence}</h2>
              <ol className="mt-6 space-y-4">
                {call.sources.map((source, index) => (
                  <li key={source.canonicalUrl} className="flex gap-4 text-sm">
                    <span className="muted">{index + 1}.</span>
                    <div className="min-w-0">
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)] hover:underline" lang="en" dir="ltr">{source.title}</a>
                      {source.publisher ? <p className="muted mt-1 text-xs" lang="en" dir="ltr">{source.publisher}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <aside className="panel mt-14 p-6">
            <p className="eyebrow">{copy.riskPerformanceNote}</p>
            <p className="muted mt-3 text-xs leading-6">{copy.riskDisclaimer}</p>
          </aside>
        </article>
      </PageFrame>
    </>
  );
}
