import { getMessages } from "@/lib/i18n/messages";
import { type LanguageSwitchLinks, type SupportedLocale } from "@/lib/i18n/locales";
import { LanguageSwitcher } from "./language-switcher";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { BrandMark, BrandWordmark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { SiteNavLink } from "./site-nav-link";

export function SiteHeader({ locale, languageSwitchLinks }: { locale: SupportedLocale; languageSwitchLinks?: LanguageSwitchLinks }) {
  const messages = getMessages(locale);
  return (
    <>
      <header className="site-header">
        <nav className="container site-nav" aria-label={messages.navigation.main}>
          <SiteNavLink locale={locale} path="/" className="brand-lockup" ariaLabel={"MemeLand · " + messages.navigation.home}>
            <BrandMark /><BrandWordmark /><span className="brand-tagline">DEX MARKET INSIGHTS</span>
          </SiteNavLink>
          <div className="site-nav__links">
            <div className="site-nav__primary">
              <SiteNavLink locale={locale} path="/about">{messages.navigation.about}</SiteNavLink>
              <SiteNavLink locale={locale} path="/research">{messages.navigation.research}</SiteNavLink>
              <SiteNavLink locale={locale} path="/track-record">{messages.navigation.trackRecord}</SiteNavLink>
            </div>
            <div className="site-nav__utilities">
              <SiteNavLink locale={locale} path="/market" className="site-nav__link site-nav__link--utility">{messages.navigation.market}</SiteNavLink>
              <SiteNavLink locale={locale} path="/member/login" className="site-nav__link site-nav__link--utility site-nav__link--member">{messages.navigation.memberLogin}</SiteNavLink>
              <LanguageSwitcher locale={locale} links={languageSwitchLinks} />
              <ThemeToggle locale={locale} />
            </div>
          </div>
          <details className="site-mobile-menu">
            <summary className="site-mobile-menu__toggle"><span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" /><span className="sr-only">{messages.navigation.menu}</span></summary>
            <div className="site-mobile-menu__panel">
              <div className="site-mobile-menu__primary">
                <SiteNavLink locale={locale} path="/about" className="site-mobile-menu__link">{messages.navigation.about}</SiteNavLink>
                <SiteNavLink locale={locale} path="/research" className="site-mobile-menu__link">{messages.navigation.research}</SiteNavLink>
                <SiteNavLink locale={locale} path="/track-record" className="site-mobile-menu__link">{messages.navigation.trackRecord}</SiteNavLink>
              </div>
              <div className="site-mobile-menu__utility">
                <SiteNavLink locale={locale} path="/market" className="site-mobile-menu__link">{messages.navigation.market}</SiteNavLink>
                <SiteNavLink locale={locale} path="/member/login" className="site-mobile-menu__link site-mobile-menu__link--action">{messages.navigation.memberLogin}</SiteNavLink>
              </div>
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
