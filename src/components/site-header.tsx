import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type LanguageSwitchLinks, type SupportedLocale } from "@/lib/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { BrandMark, BrandWordmark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader({ locale, languageSwitchLinks }: { locale: SupportedLocale; languageSwitchLinks?: LanguageSwitchLinks }) {
  const messages = getMessages(locale);
  const marketHref = localizePathname("/market", locale);

  return (
    <>
      <header className="site-header">
        <nav className="container site-nav" aria-label={messages.navigation.main}>
          <Link href={localizePathname("/", locale)} className="brand-lockup" aria-label={"MemeLand · " + messages.navigation.home}>
            <BrandMark />
            <BrandWordmark />
            <span className="brand-tagline">DEX MARKET INSIGHTS</span>
          </Link>
          <div className="site-nav__links">
            <Link href={marketHref} className="site-nav__link">
              {messages.navigation.market}
            </Link>
            <Link href={localizePathname("/member/login", locale)} className="site-nav__link">
              {messages.navigation.memberLogin}
            </Link>
            <LanguageSwitcher locale={locale} links={languageSwitchLinks} />
            <ThemeToggle locale={locale} />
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
              <LanguageSwitcher locale={locale} className="site-mobile-menu__link" links={languageSwitchLinks} />
              <ThemeToggle locale={locale} />
            </div>
          </details>
        </nav>
      </header>
      <MobileBottomNav locale={locale} />
    </>
  );
}
