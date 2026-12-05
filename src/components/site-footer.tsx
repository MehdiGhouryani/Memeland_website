import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <Link href="/" className="brand-lockup" aria-label="MEMELAND home">
            <span aria-hidden="true" className="brand-mark">
              <span className="brand-mark__core">M</span>
              <span className="brand-mark__orbit" />
            </span>
            <span className="brand-wordmark">MEMELAND</span>
          </Link>
          <nav className="site-footer__links" aria-label="Footer navigation">
            <Link href="/projects">Opportunities</Link>
            <Link href="/calls">Calls</Link>
            <Link href="/research">Research &amp; Insights</Link>
            <Link href="/track-record">Performance</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
        <div className="site-footer__bottom">
          <p>DEX market insights. Meme culture. Clear perspective.</p>
          <p>© {new Date().getFullYear()} MEMELAND. All rights reserved.</p>
        </div>
        <p className="site-footer__disclaimer">
          Digital assets are volatile and may result in loss. MEMELAND content is informational only and is not investment advice or a recommendation to trade. Verify information independently.
        </p>
      </div>
    </footer>
  );
}
