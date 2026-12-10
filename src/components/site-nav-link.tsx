"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePathname, stripLocalePrefix, type SupportedLocale } from "@/lib/i18n/locales";

export function SiteNavLink({ locale, path, children, className = "site-nav__link", ariaLabel }: {
  locale: SupportedLocale; path: string; children: React.ReactNode; className?: string; ariaLabel?: string;
}) {
  const pathname = usePathname() ?? "/";
  const currentPath = stripLocalePrefix(pathname);
  const active = path === "/" ? currentPath === "/" : currentPath === path || currentPath.startsWith(path + "/");
  return <Link href={localizePathname(path, locale)} className={className} aria-label={ariaLabel} aria-current={active ? "page" : undefined}>{children}</Link>;
}
