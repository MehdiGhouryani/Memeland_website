import Link from "next/link";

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

        <Link href="/contact" className="site-nav__action">
          <span>Contact</span>
          <span aria-hidden="true">↗</span>
        </Link>

        <details className="site-mobile-menu">
          <summary aria-label="Open navigation menu">
            <span />
            <span />
            <span className="sr-only">Menu</span>
          </summary>
          <div className="site-mobile-menu__panel">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="site-mobile-menu__link">
                {item.label}
              </Link>
            ))}
            <Link href="/contact" className="site-mobile-menu__link site-mobile-menu__link--action">
              Contact ↗
            </Link>
          </div>
        </details>
      </nav>
    </header>
  );
}
