"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, stripLocalePrefix, type SupportedLocale } from "@/lib/i18n/locales";

const destinations = [
  { path: "/", key: "home", icon: "home" },
  { path: "/about", key: "about", icon: "about" },
  { path: "/track-record", key: "trackRecord", icon: "record" },
  { path: "/research", key: "research", icon: "research" },
] as const;
type IconName = (typeof destinations)[number]["icon"];

function NavigationIcon({ name }: { name: IconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true as const };
  switch (name) {
    case "home": return <svg {...common}><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9.5V21h13V9.5" /><path d="M9.5 21v-7h5v7" /></svg>;
    case "about": return <svg {...common}><circle cx="12" cy="8" r="3.2" /><path d="M5 20c.8-3.5 3.2-5.3 7-5.3s6.2 1.8 7 5.3" /></svg>;
    case "record": return <svg {...common}><path d="M6 3.5h8l4 4V20H6z" /><path d="M14 3.5V8h4" /><path d="M9 12h6M9 15.5h6" /></svg>;
    case "research": return <svg {...common}><path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z" /><path d="M8 4.5v12a3 3 0 0 0 3 3M9 9h6M9 12h6" /></svg>;
  }
}

export function MobileBottomNav({ locale }: { locale: SupportedLocale }) {
  const pathname = usePathname() ?? "/";
  const currentPath = stripLocalePrefix(pathname);
  const messages = getMessages(locale);
  return <nav className="site-mobile-bottom" aria-label={messages.navigation.mobile}>
    {destinations.map((destination) => {
      const active = destination.path === "/" ? currentPath === "/" : currentPath === destination.path || currentPath.startsWith(destination.path + "/");
      return <Link key={destination.path} href={localizePathname(destination.path, locale)} className="site-mobile-bottom__link" aria-current={active ? "page" : undefined}><NavigationIcon name={destination.icon} /><span>{messages.navigation[destination.key]}</span></Link>;
    })}
  </nav>;
}
