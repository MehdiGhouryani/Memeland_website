import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";
import { MobileBottomNav } from "./mobile-bottom-nav";

function BrandMark() {
  return (
    <span aria-hidden="true" className="brand-mark">
      <span className="brand-mark__core">M</span>
      <span className="brand-mark__orbit" />
    </span>
  );
}

export function SiteHeader({ locale }: { locale: SupportedLocale }) {
  const messages = getMessages(locale);
  const researchHref = localizePathname("/research", locale);

  return (
    <>
      <header className="site-header">
        <nav className="container site-nav" aria-label={messages.navigation.main}>
          <Link href={localizePathname("/", locale)} className="brand-lockup" aria-label={"MEMELAND · " + messages.navigation.home}>
            <BrandMark />
            <span className="brand-wordmark">MEMELAND</span>
            <span className="brand-tagline">DEX MARKET INSIGHTS</span>
          </Link>
          <div className="site-nav__links">
            <Link href={researchHref} className="site-nav__link">
              {messages.navigation.research}
            </Link>
            <Link href={localizePathname("/member/login", locale)} className="site-nav__link">
              {messages.navigation.memberLogin}
            </Link>
            <LanguageSwitcher locale={locale} />
          </div>
          <details className="site-mobile-menu">
            <summary className="site-mobile-menu__toggle">
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span className="sr-only">{messages.navigation.menu}</span>
            </summary>
            <div className="site-mobile-menu__panel">
              <Link
                href={localizePathname("/member/login", locale)}
                className="site-mobile-menu__link site-mobile-menu__link--action"
              >
                {messages.navigation.memberLogin}
              </Link>
              <LanguageSwitcher locale={locale} className="site-mobile-menu__link" />
            </div>
          </details>
        </nav>
      </header>
      <MobileBottomNav locale={locale} />
    </>
  );
}
