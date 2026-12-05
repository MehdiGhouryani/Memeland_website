import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "MEMELAND — Research and Updates",
  description: "MEMELAND brings together public DEX opportunity research and reviewed updates across selected projects.",
  path: "/",
});

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));
}

export default async function Home() {
  const latestUpdates = await getPublishedProjectUpdateSummaries({
    locale: "en",
    page: 1,
    pageSize: 3,
  });

  return (
    <main className="min-h-screen">
      <SiteHeader />

      <section className="container home-hero home-hero--focused home-hero--client">
        <div className="home-hero__copy">
          <p className="eyebrow mb-6">MEMELAND · DEX MARKET INSIGHTS</p>
          <h1 className="home-hero__title">
            Research the opportunity.
            <span> Follow what changes.</span>
          </h1>
          <p className="home-hero__description">
            Public project research, clear context and a running record of material updates across DEX markets.
          </p>
          <div className="home-hero__actions">
            <Link href="/research" className="button-primary">
              Explore Research <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/updates" className="button-secondary">
              Latest updates
            </Link>
          </div>
        </div>
        <div className="home-hero__signature" aria-hidden="true">
          <span className="home-hero__signature-orbit home-hero__signature-orbit--outer" />
          <span className="home-hero__signature-orbit home-hero__signature-orbit--inner" />
          <span className="home-hero__signature-core">M</span>
          <span className="home-hero__signature-caption">MEMELAND / DEX INTELLIGENCE</span>
        </div>
      </section>

      <section className="container home-latest-updates" aria-labelledby="home-updates-title">
        <div className="home-latest-updates__heading">
          <div>
            <p className="eyebrow mb-3">WHAT IS CHANGING</p>
            <h2 className="section-title" id="home-updates-title">Latest updates</h2>
          </div>
          <Link href="/updates" className="home-latest-updates__all">
            All updates <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {latestUpdates.items.length > 0 ? (
          <div className="home-update-list">
            {latestUpdates.items.map((update) => (
              <Link
                key={update.id}
                href={"/projects/" + update.project.slug + "#project-updates-" + update.id}
                className="home-update-row"
              >
                <div className="home-update-row__meta">
                  <span>{update.project.name}</span>
                  <time dateTime={update.publishedAt}>{formatDate(update.publishedAt)}</time>
                </div>
                <h3>{update.title}</h3>
                <span className="home-update-row__arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="home-updates-empty">
            Reviewed project updates will appear here after publication.
          </div>
        )}
      </section>

      <section className="container home-research-entry" aria-labelledby="home-research-title">
        <div className="home-research-entry__intro">
          <p className="eyebrow mb-3">THE RESEARCH LIBRARY</p>
          <h2 className="section-title" id="home-research-title">The work behind the market.</h2>
          <p className="muted">
            Long-form analysis and public project profiles, gathered in one place.
          </p>
        </div>
        <div className="home-research-grid">
          <Link href="/research" className="home-research-card">
            <span className="home-research-card__eyebrow">01 / ARTICLES</span>
            <span className="home-research-card__title">Research &amp; insights</span>
            <span className="home-research-card__description">Read analysis, explainers and market perspectives.</span>
            <span className="home-research-card__action">Browse articles ↗</span>
          </Link>
          <Link href="/projects" className="home-research-card">
            <span className="home-research-card__eyebrow">02 / OPPORTUNITIES</span>
            <span className="home-research-card__title">Project profiles</span>
            <span className="home-research-card__description">Explore selected projects with their research context.</span>
            <span className="home-research-card__action">Explore opportunities ↗</span>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
