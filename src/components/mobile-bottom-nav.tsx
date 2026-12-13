import { SiteNavLink } from "./site-nav-link";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { getMessages } from "@/lib/i18n/messages";

const destinations = [
  { path: "/track-record", key: "trackRecord", icon: "record" },
  { path: "/market", key: "market", icon: "market" },
  { path: "/", key: "home", icon: "home" },
  { path: "/research", key: "research", icon: "research" },
  { path: "/about", key: "about", icon: "about" },
] as const;
type IconName = (typeof destinations)[number]["icon"];

function NavigationIcon({ name }: { name: IconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true as const };
  switch (name) {
    case "home": return <svg {...common}><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9.5V21h13V9.5" /><path d="M9.5 21v-7h5v7" /></svg>;
    case "about": return <svg {...common}><circle cx="12" cy="8" r="3.2" /><path d="M5 20c.8-3.5 3.2-5.3 7-5.3s6.2 1.8 7 5.3" /></svg>;
    case "record": return <svg {...common}><path d="M6 3.5h8l4 4V20H6z" /><path d="M14 3.5V8h4" /><path d="M9 12h6M9 15.5h6" /></svg>;
    case "market": return <svg {...common}><path d="M4 19.5h16M5 16l4-4 3 2 6-7" /><path d="M14.5 7H18v3.5" /></svg>;
    case "research": return <svg {...common}><path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z" /><path d="M8 4.5v12a3 3 0 0 0 3 3M9 9h6M9 12h6" /></svg>;
  }
}

export function MobileBottomNav({ locale }: { locale: SupportedLocale }) {
  const messages = getMessages(locale);
  return (
    <nav className="site-mobile-bottom" dir={locale === "fa" ? "rtl" : "ltr"} aria-label={messages.navigation.mobile}>
      {destinations.map((destination) => (
        <SiteNavLink key={destination.path} locale={locale} path={destination.path} className={`site-mobile-bottom__link${destination.path === "/" ? " site-mobile-bottom__link--home" : ""}`}>
          <span className="site-mobile-bottom__icon"><NavigationIcon name={destination.icon} /></span>
          <span className="site-mobile-bottom__label">{messages.navigation[destination.key]}</span>
        </SiteNavLink>
      ))}
    </nav>
  );
}
