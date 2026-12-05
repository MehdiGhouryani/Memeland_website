"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const destinations = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/projects", label: "Opportunities", icon: "compass" },
  { href: "/calls", label: "Calls", icon: "chart" },
  { href: "/research", label: "Research", icon: "book" },
  { href: "/about", label: "About", icon: "info" },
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
    case "compass":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m15.8 8.2-2.6 5-5 2.6 2.6-5 5-2.6Z" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 19.5V13" /><path d="M10 19.5V5" /><path d="M16 19.5v-9" /><path d="M22 19.5V8" /><path d="M2.5 21h19" /></svg>;
    case "book":
      return <svg {...common}><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7a3 3 0 0 1-3-3V6a1.5 1.5 0 0 1 1-1.5Z" /><path d="M4 17a3 3 0 0 1 3-3h12" /><path d="M8 8h7M8 11h7" /></svg>;
    case "info":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 7.5h.01" /></svg>;
  }
}

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="site-mobile-bottom" aria-label="Primary mobile navigation">
      {destinations.map((destination) => {
        const active = destination.href === "/"
          ? pathname === "/"
          : pathname === destination.href || pathname.startsWith(destination.href + "/");

        return (
          <Link
            key={destination.href}
            href={destination.href}
            className="site-mobile-bottom__link"
            aria-current={active ? "page" : undefined}
          >
            <NavigationIcon name={destination.icon} />
            <span>{destination.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
