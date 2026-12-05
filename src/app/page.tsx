import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "MEMELAND — DEX Market Insights",
  description: "An introduction to MEMELAND and its perspective on DEX market opportunities, calls and research.",
  path: "/",
});

const sections = [
  {
    number: "01",
    eyebrow: "DISCOVERY",
    title: "Opportunities",
    description: "Explore projects and narratives attracting attention across DEX markets.",
    href: "/projects",
    action: "Explore opportunities",
  },
  {
    number: "02",
    eyebrow: "SETUPS",
    title: "Calls",
    description: "Review published market calls and the thinking behind each setup.",
    href: "/calls",
    action: "Explore Calls",
  },
  {
    number: "03",
    eyebrow: "PERSPECTIVE",
    title: "Research & Insights",
    description: "Read market perspectives and context from the wider ecosystem.",
    href: "/research",
    action: "Read research",
  },
  {
    number: "04",
    eyebrow: "TRANSPARENCY",
    title: "Performance",
    description: "Understand how MEMELAND approaches the review of market ideas.",
    href: "/track-record",
    action: "Our approach",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <SiteHeader />

      <section className="container home-hero home-hero--focused">
        <div className="home-hero__copy">
          <p className="eyebrow mb-6">MEMELAND · DEX MARKET INSIGHTS</p>
          <h1 className="home-hero__title">
            A closer look at the <span>DEX market.</span>
          </h1>
          <p className="home-hero__description">
            MEMELAND brings together selected opportunities, market calls and research — with a perspective shaped by meme culture and an awareness of risk.
          </p>
          <div className="home-hero__actions">
            <Link href="/projects" className="button-primary">
              Explore opportunities <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/calls" className="button-secondary">
              Explore Calls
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

      <section className="container home-areas" aria-labelledby="home-areas-title">
        <div className="home-areas__heading">
          <div>
            <p className="eyebrow mb-3">EXPLORE MEMELAND</p>
            <h2 className="section-title" id="home-areas-title">The main areas.</h2>
          </div>
          <p className="muted">
            Explore opportunities, follow calls and understand the wider market context.
          </p>
        </div>

        <div className="home-area-grid">
          {sections.map((section) => (
            <article key={section.href} className="home-area-card">
              <div className="home-area-card__top">
                <span>{section.eyebrow}</span>
                <span>{section.number}</span>
              </div>
              <h3>{section.title}</h3>
              <p>{section.description}</p>
              <Link href={section.href}>
                {section.action} <span aria-hidden="true">↗</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="container home-membership-hint">
        <div className="home-membership-hint__copy">
          <p className="eyebrow mb-3">MEMELAND</p>
          <h2>Meme culture. Market curiosity. Risk awareness.</h2>
          <p className="muted">
            Explore the public work and review every market idea in its original context.
          </p>
        </div>
        <Link href="/calls" className="button-secondary">
          Browse public Calls <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <SiteFooter />
    </main>
  );
}
