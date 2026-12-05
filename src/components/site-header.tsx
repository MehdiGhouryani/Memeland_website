import Link from "next/link";
import { MobileBottomNav } from "./mobile-bottom-nav";

const navigation = [
  { href: "/projects", label: "Opportunities" },
  { href: "/calls", label: "Calls" },
  { href: "/research", label: "Research & Insights" },
  { href: "/track-record", label: "Performance" },
  { href: "/about", label: "About" },
] as const;

function BrandMark() {
  return (
    <span aria-hidden="true" className="brand-mark">
      <span className="brand-mark__core">M</span>
      <span className="brand-mark__orbit" />
    </span>
  );
}

export function SiteHeader() {
  return (
    <>
      <header className="site-header">
        <nav className="container site-nav" aria-label="Main navigation">
          <Link href="/" className="brand-lockup" aria-label="MEMELAND home">
            <BrandMark />
            <span className="brand-wordmark">MEMELAND</span>
            <span className="brand-tagline">DEX MARKET INSIGHTS</span>
          </Link>
          <div className="site-nav__links">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="site-nav__link">
                {item.label}
              </Link>
            ))}
          </div>
          <Link href="/calls" className="site-nav__action" aria-label="Explore public Calls">
            <span>Explore Calls</span>
            <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </header>
      <MobileBottomNav />
    </>
  );
}
