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
  { path: "/market", key: "market", icon: "chart" },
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
    case "chart":
      return <svg {...common}><path d="M4 19.5h16" /><path d="M6.5 16V10" /><path d="M12 16V5" /><path d="M17.5 16v-8" /><path d="m5 7 5-3 5 2 4-3" /></svg>;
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
