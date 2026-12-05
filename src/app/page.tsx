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
  { title: "Opportunities", description: "An introduction to projects and narratives attracting attention across DEX markets.", href: "/projects" },
  { title: "Calls", description: "Selected market calls and the thinking behind them.", href: "/calls" },
  { title: "Research & Insights", description: "Notes and context to help make sense of the wider market.", href: "/research" },
  { title: "Performance", description: "A clear and honest view of how market ideas are reviewed.", href: "/track-record" },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="container py-24 md:py-32">
        <div className="max-w-3xl">
          <p className="eyebrow mb-6">MEMELAND · DEX MARKET INSIGHTS</p>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight md:text-7xl">
            A closer look at the <span className="text-[var(--accent)]">DEX market.</span>
          </h1>
          <p className="muted mt-7 max-w-2xl text-base leading-8">
            MEMELAND brings together selected opportunities, market calls and research — with a perspective shaped by meme culture and an awareness of risk.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/projects" className="button-primary">EXPLORE OPPORTUNITIES ↗</Link>
            <Link href="/about" className="button-secondary">ABOUT MEMELAND</Link>
          </div>
        </div>
      </section>

      <section className="container pb-24">
        <div className="mb-8">
          <p className="eyebrow mb-3">EXPLORE MEMELAND</p>
          <h2 className="section-title">The main areas.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {sections.map((section) => (
            <article key={section.href} className="panel flex flex-col p-6">
              <h3 className="text-xl font-semibold">{section.title}</h3>
              <p className="muted mt-3 flex-1 text-sm leading-7">{section.description}</p>
              <Link href={section.href} className="mt-7 text-xs font-semibold text-[var(--accent)]">LEARN MORE ↗</Link>
            </article>
          ))}
        </div>
      </section>

      <section className="container pb-24">
        <div className="panel flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center md:p-10">
          <div>
            <p className="eyebrow mb-3">ABOUT MEMELAND</p>
            <h2 className="text-2xl font-semibold">Meme culture. Market curiosity.</h2>
            <p className="muted mt-3 text-sm">Get to know the idea behind MEMELAND.</p>
          </div>
          <Link href="/contact" className="button-secondary">CONTACT ↗</Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
