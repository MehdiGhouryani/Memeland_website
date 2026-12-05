import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "MEMELAND — DEX Opportunity Intelligence",
  description: "Discover emerging DEX narratives, follow trading setups and analysis, and approach the meme-coin market with curiosity and risk awareness.",
  path: "/",
});

const focusAreas = [
  {
    icon: "💎",
    eyebrow: "DISCOVERY",
    title: "Gem hunting",
    description: "Spot emerging tokens and narratives early. Explore the story, verify the contract and understand what is attracting attention before drawing a conclusion.",
    href: "/projects",
    link: "EXPLORE OPPORTUNITIES",
  },
  {
    icon: "⚡",
    eyebrow: "SETUPS",
    title: "Calls & analysis",
    description: "A ticker is not a trade plan. MEMELAND's approach separates the idea from the setup: timing, entry logic, targets, invalidation and ongoing context.",
    href: "/about",
    link: "HOW WE APPROACH THE MARKET",
  },
  {
    icon: "🧪",
    eyebrow: "CONVICTION",
    title: "Mid-term watchlist",
    description: "Follow projects with a developing product, ecosystem or narrative. Track catalysts and risks instead of relying on a ticker or a headline alone.",
    href: "/projects",
    link: "BROWSE PROJECT RESEARCH",
  },
];

const workflow = [
  ["01", "Discover", "Scan the DEX landscape for tokens, products and narratives worth a closer look."],
  ["02", "Investigate", "Check the story, token identity, liquidity context and the reasons an opportunity may fail."],
  ["03", "Define the setup", "Separate a market idea from a time-stamped trading plan with explicit risk and invalidation."],
  ["04", "Review the outcome", "Keep updates and results traceable. A later price high is not the same as an achievable trade return."],
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="fixed inset-0 grid-lines pointer-events-none" aria-hidden="true" />
      <SiteHeader />

      <section className="container home-hero">
        <div className="home-hero__copy">
          <p className="eyebrow mb-7">DEX OPPORTUNITY INTELLIGENCE · MEME-NATIVE BY NATURE</p>
          <h1 className="home-hero__title">
            Find the narrative.
            <br />
            Follow the <span>setup.</span>
          </h1>
          <p className="home-hero__description">
            MEMELAND explores the fast-moving world of DEX tokens and emerging narratives — from early gem discovery to trading analysis and mid-term opportunities. Curious by nature. Disciplined about risk.
          </p>
          <div className="home-hero__actions">
            <Link href="/projects" className="button-primary">
              EXPLORE OPPORTUNITIES <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/about" className="button-secondary">
              GET TO KNOW MEMELAND
            </Link>
          </div>
          <div className="home-hero__notes" aria-label="MEMELAND principles">
            <span className="home-hero__note"><span className="home-hero__note-mark">✳</span> MEME CULTURE</span>
            <span className="home-hero__note"><span className="home-hero__note-mark">◈</span> MARKET CURIOSITY</span>
            <span className="home-hero__note"><span className="home-hero__note-mark">⌁</span> RISK AWARENESS</span>
          </div>
        </div>

        <div className="radar-panel" aria-label="Decorative MEMELAND opportunity radar illustration">
          <div className="radar-panel__top">
            <span>MEMELAND / OPPORTUNITY RADAR</span>
            <span>CONCEPT VIEW</span>
          </div>
          <div className="radar-core" aria-hidden="true">
            <span className="radar-core__ring radar-core__ring--outer" />
            <span className="radar-core__ring radar-core__ring--middle" />
            <span className="radar-core__ring radar-core__ring--inner" />
            <span className="radar-core__coin">M</span>
            <span className="radar-core__point radar-core__point--one" />
            <span className="radar-core__point radar-core__point--two" />
          </div>
          <div className="radar-tags" aria-label="Areas of focus">
            <span className="radar-tag"><span>💎</span> DISCOVERY</span>
            <span className="radar-tag"><span>🐳</span> ON-CHAIN CONTEXT</span>
            <span className="radar-tag"><span>⚡</span> SETUPS</span>
          </div>
          <div className="radar-panel__bottom">
            <div>
              <strong>Think beyond the ticker.</strong>
              <span>Story · Structure · Risk · Timing</span>
            </div>
            <span aria-hidden="true" className="text-2xl text-[var(--accent)]">↗</span>
          </div>
        </div>
      </section>

      <section className="home-section home-section--soft">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow mb-4">THE MEMELAND PLAYBOOK</p>
              <h2 className="section-title">More than a <span className="text-[var(--accent)]">ticker call.</span></h2>
            </div>
            <p className="section-heading__description">
              The market moves on attention, liquidity and narratives. The work is to separate an interesting story from a setup that can be clearly explained — including what could go wrong.
            </p>
          </div>
          <div className="feature-grid">
            {focusAreas.map((area) => (
              <article key={area.eyebrow} className="feature-card">
                <div className="feature-card__icon" aria-hidden="true">{area.icon}</div>
                <p className="eyebrow mt-6">{area.eyebrow}</p>
                <h3>{area.title}</h3>
                <p>{area.description}</p>
                <Link href={area.href} className="text-link mt-7 inline-flex">{area.link} ↗</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow mb-4">FROM IDEA TO REVIEW</p>
              <h2 className="section-title">A process behind <span className="text-[var(--accent)]">the hunt.</span></h2>
            </div>
            <p className="section-heading__description">
              Speed matters in DEX markets. So do timestamps, clear assumptions and the discipline to preserve the original setup when the story changes.
            </p>
          </div>
          <div className="process-grid">
            {workflow.map(([number, title, description]) => (
              <article key={number} className="process-step">
                <span className="process-step__number">{number} / PROCESS</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--soft">
        <div className="container">
          <div className="trust-panel">
            <div>
              <p className="eyebrow mb-4">PERFORMANCE, WITH CONTEXT</p>
              <h2 className="section-title max-w-2xl">A green number means little without <span className="text-[var(--accent)]">the full trade.</span></h2>
              <p className="muted mt-5 max-w-2xl text-sm leading-7">
                Maximum token price movement, a tracked paper setup and an executed trade are different results. MEMELAND's public performance reporting will distinguish them and show figures only when the evidence and calculation method are ready.
              </p>
              <Link href="/track-record" className="text-link mt-7 inline-flex">SEE PERFORMANCE STANDARDS ↗</Link>
            </div>
            <div className="trust-panel__stamp" aria-hidden="true">◎</div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow mb-4">RESEARCH & INSIGHTS</p>
              <h2 className="section-title">Know the <span className="text-[var(--accent)]">why.</span></h2>
            </div>
            <p className="section-heading__description">
              Practical explainers and deeper analysis can add context to an opportunity. They are not substitutes for a trading setup or a guarantee of an outcome.
            </p>
          </div>
          <Link href="/research" className="button-secondary">
            EXPLORE RESEARCH <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="container pb-24">
        <div className="panel flex flex-col items-start justify-between gap-8 p-8 md:flex-row md:items-end md:p-12">
          <div>
            <p className="eyebrow mb-4">WELCOME TO THE MEMELAND</p>
            <h2 className="section-title max-w-2xl">Stay curious. Keep your risk in view.</h2>
            <p className="muted mt-4 max-w-xl text-sm leading-7">
              Explore the brand, its approach to the DEX market and the research behind selected opportunities.
            </p>
          </div>
          <Link href="/about" className="button-primary">ABOUT MEMELAND ↗</Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
