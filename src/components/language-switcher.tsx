"use client";

import { usePathname } from "next/navigation";
import { localizePathname, type LanguageSwitchLinks, type SupportedLocale } from "@/lib/i18n/locales";

export function LanguageSwitcher({
  locale,
  className = "site-nav__link",
  links,
}: {
  locale: SupportedLocale;
  className?: string;
  links?: LanguageSwitchLinks;
}) {
  const pathname = usePathname() ?? "/";
  const nextLocale: SupportedLocale = locale === "fa" ? "en" : "fa";
  const label = nextLocale === "en" ? "EN" : "FA";
  const accessibleLabel = nextLocale === "en" ? "Switch language to English" : "تغییر زبان به فارسی";

  return (
    <a
      href={links?.[nextLocale] ?? localizePathname(pathname, nextLocale)}
      className={className}
      lang={nextLocale}
      hrefLang={nextLocale}
      title={accessibleLabel}
    >
      {label}<span className="sr-only"> {accessibleLabel}</span>
    </a>
  );
}
