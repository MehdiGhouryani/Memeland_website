import Link from "next/link";
import { MobileBottomNav } from "./mobile-bottom-nav";

const navigation = [
  { href: "/research", label: "Research" },
  { href: "/updates", label: "Updates" },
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
        </nav>
      </header>
      <MobileBottomNav />
    </>
  );
}
