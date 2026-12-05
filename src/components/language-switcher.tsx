"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";

export function LanguageSwitcher({
  locale,
  className = "site-nav__link",
}: {
  locale: SupportedLocale;
  className?: string;
}) {
  const pathname = usePathname() ?? "/";
  const nextLocale: SupportedLocale = locale === "fa" ? "en" : "fa";
  const label = nextLocale === "en" ? "EN" : "فا";
  const accessibleLabel = nextLocale === "en" ? "Switch language to English" : "تغییر زبان به فارسی";

  return (
    <Link
      href={localizePathname(pathname, nextLocale)}
      className={className}
      lang={nextLocale}
      hrefLang={nextLocale}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      {label}
    </Link>
  );
}
