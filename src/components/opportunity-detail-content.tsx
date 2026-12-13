import Link from "next/link";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname } from "@/lib/i18n/locales";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { callCardLabels, getOpportunityTypeLabel, sourceCountLabel } from "@/lib/i18n/content-labels";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import type { RichTextDocument } from "@/modules/content/contracts";
import type { ProjectOpportunity } from "@/modules/content/project-contracts";
import type { PublicCallSummary } from "@/modules/content/public-call-dal";

type OpportunityUpdateView = {
  id: string;
  locale: SupportedLocale;
  title: string;
  body: RichTextDocument;
  publishedAt: string;
  author: { displayName: string };
  sources: Array<{ title: string; publisher: string | null; canonicalUrl: string }>;
};

type OpportunityProfileView = {
  projectId: string;
  slug: string;
  locale: SupportedLocale;
  name: string;
  summary: string;
  publishedAt: string | null;
  sources: Array<{ title: string; publisher: string | null; canonicalUrl: string }>;
  opportunity: ProjectOpportunity;
  thesis: string;
  risks: string[];
  catalysts: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  author: { displayName: string };
  updates: OpportunityUpdateView[];
};

export function OpportunityDetailContent({
  project,
  calls,
  locale,
}: {
  project: OpportunityProfileView;
  calls: PublicCallSummary[];
  locale: SupportedLocale;
}) {
  const allMessages = getMessages(locale);
  const copy = allMessages.projectDetail;
  return (
<article className="mx-auto max-w-4xl">
          <div className="project-detail__meta mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--line)] py-5 text-xs text-[var(--muted)]" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
            {project.publishedAt ? <time dateTime={project.publishedAt}>{copy.published} {formatDate(locale, project.publishedAt, { dateStyle: "long" })}</time> : null}
            <span>{copy.researchBy} {project.author.displayName}</span>
            <span>{sourceCountLabel(locale, project.sources.length)}</span>
          </div>

          {project.locale !== locale ? (
            <p className="muted mb-4 text-xs" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
              {project.locale === "en" ? allMessages.language.contentEnglish : allMessages.language.contentPersian}
            </p>
          ) : null}
          <div lang={project.locale} dir={project.locale === "fa" ? "rtl" : "ltr"}>
            {project.opportunity.opportunityType === "TOKEN" ? (
              <section className="panel mb-12 p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="eyebrow">{copy.tokenIdentity}</p>
                  <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider" dir="ltr">{project.opportunity.chainId}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-baseline gap-4">
                  <h2 className="text-3xl font-semibold tracking-tight" dir="ltr">{project.opportunity.symbol}</h2>
                  <span className="muted text-xs">{copy.contractAddress}</span>
                </div>
                {project.opportunity.contractAddress ? (
                  <code dir="ltr" className="mt-3 block break-all rounded-lg border border-[var(--line)] bg-[var(--code-background)] p-3 text-xs">{project.opportunity.contractAddress}</code>
                ) : null}
                <div className="mt-5 flex flex-wrap gap-5 text-xs" dir="auto">
                  {project.opportunity.websiteUrl ? <a href={project.opportunity.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{copy.officialWebsite} ↗</a> : null}
                  {project.opportunity.dexUrl ? <a href={project.opportunity.dexUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{copy.dexTrading} ↗</a> : null}
                  {project.opportunity.twitterUrl ? <a href={project.opportunity.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{copy.officialX} ↗</a> : null}
                  {project.opportunity.telegramUrl ? <a href={project.opportunity.telegramUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">{copy.officialTelegram} ↗</a> : null}
                </div>
              </section>
            ) : project.opportunity.opportunityType !== "UNCLASSIFIED" ? (
              <div className="mb-10">
                <span className="project-detail__type rounded-full border border-[var(--line)] px-3 py-1 tracking-wider">{getOpportunityTypeLabel(project.opportunity.opportunityType, locale)}</span>
              </div>
            ) : null}

            <section>
              <p className="eyebrow mb-4">{copy.thesis}</p>
              <p className="text-base leading-8 text-[var(--text)] whitespace-pre-wrap">{project.thesis}</p>
            </section>
          </div>

          {calls.length > 0 ? (
            <section className="mt-14 border-t border-[var(--line)] pt-10">
              <div className="flex flex-wrap items-end justify-between gap-5" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                <div>
                  <p className="eyebrow mb-3">{copy.publishedSetups}</p>
                  <h2 className="section-title text-3xl">{copy.callsFor} <bdi dir="ltr">{project.opportunity.symbol}</bdi></h2>
                  <p className="muted mt-3 text-xs">{copy.onlyPublicSetups}</p>
                </div>
                <Link href={localizePathname("/market", locale) + "?channel=PUBLIC"} className="text-link">{copy.allPublicCalls} ↗</Link>
              </div>
              <div className="mt-7 grid gap-4 md:grid-cols-2">
                {calls.map((call) => {
                  const { horizon, risk } = callCardLabels(locale, call);
                  return (
                    <article key={call.slug} className="panel p-6" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="rounded-full border border-[var(--line)] px-3 py-1 text-xs text-[var(--accent)]">{copy.setup} #{call.setupNumber}</span>
                        <span className="muted text-xs">{horizon} · {risk}</span>
                      </div>
                      <h3 dir="auto" className="mt-4 text-lg font-semibold">
                        <Link href={localizePathname("/calls/" + call.slug, locale)} className="transition-colors hover:text-[var(--accent)]">{call.title}</Link>
                      </h3>
                      <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[var(--line)] py-4">
                        <div><p className="muted text-xs">{copy.entryRange} · <bdi dir="ltr">{call.quoteSymbol}</bdi></p><p dir="ltr" className="mt-1 text-xs font-numeric">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p></div>
                        <div><p className="muted text-xs">{copy.issued}</p><p className="mt-1 text-xs">{formatDate(locale, call.issuedAt, { dateStyle: "medium" })}</p></div>
                      </div>
                      <Link href={localizePathname("/calls/" + call.slug, locale)} className="text-link mt-5 inline-flex">{copy.viewSetup} ↗</Link>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}

          <div className="mt-14 grid gap-5 md:grid-cols-2" lang={project.locale} dir={project.locale === "fa" ? "rtl" : "ltr"}>
            <section className="panel p-7">
              <p className="eyebrow">{copy.materialRisks}</p>
              <h2 className="mt-4 text-xl">{copy.whatCouldGoWrong}</h2>
              <ul className="muted mt-5 list-disc space-y-3 ps-5 text-sm leading-7">
                {project.risks.map((risk, index) => <li key={index}>{risk}</li>)}
              </ul>
            </section>
            <section className="panel p-7">
              <p className="eyebrow">{copy.potentialCatalysts}</p>
              <h2 className="mt-4 text-xl">{copy.whatMayChangeThesis}</h2>
              {project.catalysts.length > 0 ? (
                <ul className="muted mt-5 list-disc space-y-3 ps-5 text-sm leading-7">
                  {project.catalysts.map((catalyst, index) => <li key={index}>{catalyst}</li>)}
                </ul>
              ) : <p className="muted mt-5 text-sm leading-7">{copy.noCatalysts}</p>}
            </section>
          </div>

          {project.updates.length > 0 ? (
            <section id="project-updates" className="mt-16 border-t border-[var(--line)] pt-10">
              <div className="flex flex-wrap items-end justify-between gap-4" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                <div>
                  <p className="eyebrow mb-3">{copy.history}</p>
                  <h2 className="section-title text-3xl">{copy.opportunityUpdates}</h2>
                </div>
                <Link href={localizePathname("/updates", locale)} className="text-link">{copy.allUpdates} ↗</Link>
              </div>
              <div className="mt-8 space-y-8">
                {project.updates.map((update) => (
                  <section key={update.id} id={"project-updates-" + update.id}
                    className="border-s border-[var(--accent)]/40 ps-6" lang={update.locale} dir={update.locale === "fa" ? "rtl" : "ltr"}>
                    {update.locale !== locale ? (
                      <p className="muted mb-3 text-[10px]" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                        {update.locale === "en" ? allMessages.language.contentEnglish : allMessages.language.contentPersian}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <time dateTime={update.publishedAt}>{formatDate(locale, update.publishedAt, { dateStyle: "long" })}</time>
                      <span>{getMessages(locale).updates.by} {update.author.displayName}</span>
                    </div>
                    <h3 className="mt-3 text-xl">{update.title}</h3>
                    <RichTextRenderer document={update.body} className="article-copy mt-5 space-y-5 text-sm leading-7 text-[var(--text)]" />
                    {update.sources.length > 0 ? (
                      <details className="project-update__sources">
                        <summary>{copy.updateSources} ({update.sources.length})</summary>
                        <ul>
                          {update.sources.map((source) => (
                            <li key={source.canonicalUrl}>
                              <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer">{source.title} <span aria-hidden="true">↗</span></a>
                              {source.publisher ? <span>{source.publisher}</span> : null}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : <p className="project-update__no-sources">{copy.noUpdateSources}</p>}
                  </section>
                ))}
              </div>
            </section>
          ) : null}

          {project.sources.length > 0 ? (
            <section className="mt-16 border-t border-[var(--line)] pt-8" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
              <h2 className="section-title text-2xl">{copy.sources}</h2>
              <ol className="mt-6 space-y-4">
                {project.sources.map((source, index) => (
                  <li key={source.canonicalUrl} className="flex gap-4 text-sm">
                    <span className="muted">{index + 1}.</span>
                    <div className="min-w-0">
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)] hover:underline" dir="auto">{source.title}</a>
                      {source.publisher ? <p className="muted mt-1 text-xs" dir="auto">{source.publisher}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <aside className="panel mt-16 p-6" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
            <p className="eyebrow">{copy.researchDisclaimer}</p>
            <p className="muted mt-3 text-xs leading-6">{copy.disclaimer}</p>
          </aside>
        </article>
  );
}
