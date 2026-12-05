"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getMessages } from "@/lib/i18n/messages";
import {
  localizePathname,
  stripLocalePrefix,
  type SupportedLocale,
} from "@/lib/i18n/locales";

const destinations = [
  { path: "/", key: "home", icon: "home" },
  { path: "/research", key: "research", icon: "book" },
] as const;

type IconName = (typeof destinations)[number]["icon"];

function NavigationIcon({ name }: { name: IconName }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "home":
      return <svg {...common}><path d="m3.5 10 8.5-7 8.5 7" /><path d="M5.5 9.5V21h13V9.5" /><path d="M9.5 21v-7h5v7" /></svg>;
    case "book":
      return <svg {...common}><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7a3 3 0 0 1-3-3V6a1.5 1.5 0 0 1 1-1.5Z" /><path d="M4 17a3 3 0 0 1 3-3h12" /><path d="M8 8h7M8 11h7" /></svg>;
  }
}

export function MobileBottomNav({ locale }: { locale: SupportedLocale }) {
  const pathname = usePathname() ?? "/";
  const currentPath = stripLocalePrefix(pathname);
  const messages = getMessages(locale);

  return (
    <nav className="site-mobile-bottom" aria-label={messages.navigation.mobile}>
      {destinations.map((destination) => {
        const active = destination.path === "/"
          ? currentPath === "/"
          : currentPath === destination.path || currentPath.startsWith(destination.path + "/");
        const href = localizePathname(destination.path, locale);
        const label = messages.navigation[destination.key];

        return (
          <Link
            key={destination.path}
            href={href}
            className="site-mobile-bottom__link"
            aria-current={active ? "page" : undefined}
          >
            <NavigationIcon name={destination.icon} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
