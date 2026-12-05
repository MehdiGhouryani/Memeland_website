import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { env } from "@/lib/env";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedProjectDetail } from "@/modules/content/public-dal";
import { getPublishedCallsForOpportunity } from "@/modules/content/public-call-dal";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function loadProject(slug: string) {
  return getPublishedProjectDetail({ locale: "en", slug });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await loadProject(slug);

  if (!project) {
    return {
      title: "Opportunity not found | MEMELAND",
      robots: { index: false, follow: false },
    };
  }

  return createPageMetadata({
    title: project.seoTitle ?? project.name,
    description: project.seoDescription ?? project.summary,
    path: `/projects/${project.slug}`,
    indexable: true,
  });
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const project = await loadProject(slug);
  if (!project) notFound();
  const calls = project.opportunity.opportunityType === "TOKEN"
    ? await getPublishedCallsForOpportunity({ projectId: project.projectId, limit: 6 })
    : [];

  const canonicalUrl = new URL(`/projects/${project.slug}`, env.APP_URL).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Report",
    "@id": `${canonicalUrl}#report`,
    headline: project.name,
    description: project.seoDescription ?? project.summary,
    datePublished: project.publishedAt,
    dateModified: project.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: project.author.displayName },
    publisher: { "@type": "Organization", name: "MEMELAND", url: env.APP_URL },
    inLanguage: "en",
    citation: project.sources.map((source) => ({
      "@type": "CreativeWork",
      name: source.title,
      url: source.canonicalUrl,
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <PageFrame eyebrow="OPPORTUNITY PROFILE" title={project.name} description={project.summary}>
        <article className="mx-auto max-w-4xl">
          <div className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[var(--line)] py-5 text-xs text-[var(--muted)]">
            <time dateTime={project.publishedAt}>
              Published {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(project.publishedAt))}
            </time>
            <span>Research by {project.author.displayName}</span>
            <span>{project.sources.length} cited sources</span>
          </div>

          {project.opportunity.opportunityType === "TOKEN" ? (
            <section className="panel mb-12 p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="eyebrow">TOKEN IDENTITY</p>
                <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{project.opportunity.chainId}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-baseline gap-4">
                <h2 className="text-3xl font-semibold tracking-tight">{project.opportunity.symbol}</h2>
                <span className="muted text-xs">Contract / mint address</span>
              </div>
              <code className="mt-3 block break-all rounded-lg border border-[var(--line)] bg-[#090d12] p-3 text-xs">{project.opportunity.contractAddress}</code>
              <div className="mt-5 flex flex-wrap gap-5 text-xs">
                {project.opportunity.websiteUrl ? <a href={project.opportunity.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">Official website ↗</a> : null}
                {project.opportunity.dexUrl ? <a href={project.opportunity.dexUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">DEX / trading page ↗</a> : null}
                {project.opportunity.twitterUrl ? <a href={project.opportunity.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">Official X / Twitter ↗</a> : null}
                {project.opportunity.telegramUrl ? <a href={project.opportunity.telegramUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">Official Telegram ↗</a> : null}
              </div>
            </section>
          ) : project.opportunity.opportunityType !== "UNCLASSIFIED" ? (
            <div className="mb-10">
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{project.opportunity.opportunityType}</span>
            </div>
          ) : null}

          <section>
            <p className="eyebrow mb-4">OPPORTUNITY THESIS</p>
            <p className="text-base leading-8 text-[var(--text)] whitespace-pre-wrap">{project.thesis}</p>
          </section>

          {calls.length > 0 ? (
            <section className="mt-14 border-t border-[var(--line)] pt-10">
              <div className="flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="eyebrow mb-3">PUBLISHED SETUPS</p>
                  <h2 className="section-title text-3xl">Calls for {project.opportunity.symbol}</h2>
                  <p className="muted mt-3 text-xs">Only public, independently approved and issued setups appear here.</p>
                </div>
                <Link href="/calls" className="text-link">ALL PUBLIC CALLS ↗</Link>
              </div>
              <div className="mt-7 grid gap-4 md:grid-cols-2">
                {calls.map((call) => (
                  <article key={call.slug} className="panel p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] text-[var(--accent)]">SETUP #{call.setupNumber}</span>
                      <span className="muted text-[10px]">{call.horizon.replaceAll("_", " ")} · {call.riskLevel} RISK</span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">
                      <Link href={`/calls/${call.slug}`} className="transition-colors hover:text-[var(--accent)]">{call.title}</Link>
                    </h3>
                    <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[var(--line)] py-4">
                      <div><p className="muted text-[10px]">ENTRY RANGE · {call.quoteSymbol}</p><p className="mt-1 font-mono text-xs">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p></div>
                      <div><p className="muted text-[10px]">ISSUED</p><p className="mt-1 text-xs">{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(call.issuedAt))}</p></div>
                    </div>
                    <Link href={`/calls/${call.slug}`} className="text-link mt-5 inline-flex">VIEW SETUP ↗</Link>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <div className="mt-14 grid gap-5 md:grid-cols-2">
            <section className="panel p-7">
              <p className="eyebrow">MATERIAL RISKS</p>
              <h2 className="mt-4 text-xl">What could go wrong</h2>
              <ul className="muted mt-5 list-disc space-y-3 pl-5 text-sm leading-7">
                {project.risks.map((risk, index) => <li key={index}>{risk}</li>)}
              </ul>
            </section>
            <section className="panel p-7">
              <p className="eyebrow">POTENTIAL CATALYSTS</p>
              <h2 className="mt-4 text-xl">What may change the thesis</h2>
              {project.catalysts.length > 0 ? (
                <ul className="muted mt-5 list-disc space-y-3 pl-5 text-sm leading-7">
                  {project.catalysts.map((catalyst, index) => <li key={index}>{catalyst}</li>)}
                </ul>
              ) : (
                <p className="muted mt-5 text-sm leading-7">No catalysts have been verified for publication.</p>
              )}
            </section>
          </div>

          {project.updates.length > 0 ? (
            <section id="project-updates" className="mt-16 border-t border-[var(--line)] pt-10">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow mb-3">OPPORTUNITY HISTORY</p>
                  <h2 className="section-title text-3xl">Opportunity updates</h2>
                </div>
                <Link href="/updates" className="text-link">ALL UPDATES ↗</Link>
              </div>
              <div className="mt-8 space-y-8">
                {project.updates.map((update) => (
                  <section key={update.id} id={"project-updates-" + update.id} className="border-l border-[var(--accent)]/40 pl-6">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <time dateTime={update.publishedAt}>
                        {new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(update.publishedAt))}
                      </time>
                      <span>By {update.author.displayName}</span>
                    </div>
                    <h3 className="mt-3 text-xl">{update.title}</h3>
                    <RichTextRenderer document={update.body} className="article-copy mt-5 space-y-5 text-sm leading-7 text-[var(--text)]" />
                    {update.sources.length > 0 ? (
                      <details className="project-update__sources">
                        <summary>Sources ({update.sources.length})</summary>
                        <ul>
                          {update.sources.map((source) => (
                            <li key={source.canonicalUrl}>
                              <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer">
                                {source.title} <span aria-hidden="true">↗</span>
                              </a>
                              {source.publisher ? <span>{source.publisher}</span> : null}
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <p className="project-update__no-sources">No update-specific source references are linked.</p>
                    )}
                  </section>
                ))}
              </div>
            </section>
          ) : null}

          {project.sources.length > 0 ? (
            <section className="mt-16 border-t border-[var(--line)] pt-8">
              <h2 className="section-title text-2xl">Sources and further reading</h2>
              <ol className="mt-6 space-y-4">
                {project.sources.map((source, index) => (
                  <li key={source.canonicalUrl} className="flex gap-4 text-sm">
                    <span className="muted">{index + 1}.</span>
                    <div className="min-w-0">
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--accent)] hover:underline">
                        {source.title}
                      </a>
                      {source.publisher ? <p className="muted mt-1 text-xs">{source.publisher}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <aside className="panel mt-16 p-6">
            <p className="eyebrow">RESEARCH DISCLAIMER</p>
            <p className="muted mt-3 text-xs leading-6">
              This material is provided for informational and educational purposes only. It is not investment advice, an offer, or a recommendation to buy or sell any asset. Digital assets involve substantial risk; verify primary sources and consider the stated limitations independently.
            </p>
          </aside>
        </article>
      </PageFrame>
    </>
  );
}
