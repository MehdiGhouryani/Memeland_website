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
            <Link href="/research">Research</Link>
            <Link href="/track-record">Performance</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
        <div className="site-footer__bottom">
          <p>Independent thinking. Meme-native perspective. Risk-aware decisions.</p>
          <p>© {new Date().getFullYear()} MEMELAND. All rights reserved.</p>
        </div>
        <p className="site-footer__disclaimer">
          Digital assets, especially newly launched tokens and meme coins, involve substantial risk, volatility and potential loss of capital. MEMELAND content is provided for informational and educational purposes only and is not investment advice, a solicitation, or a recommendation to buy or sell any asset. Past price movement does not guarantee future results. Verify token contracts and sources independently.
        </p>
      </div>
    </footer>
  );
}
