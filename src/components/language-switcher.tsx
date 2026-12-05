"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";

export function LanguageSwitcher({ locale }: { locale: SupportedLocale }) {
  const pathname = usePathname() ?? "/";
  const nextLocale: SupportedLocale = locale === "fa" ? "en" : "fa";
  const label = nextLocale === "en" ? "EN" : "فا";
  const accessibleLabel = nextLocale === "en" ? "Switch language to English" : "تغییر زبان به فارسی";

  return (
    <Link
      href={localizePathname(pathname, nextLocale)}
      className="site-nav__link"
      lang={nextLocale}
      hrefLang={nextLocale}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      {label}
    </Link>
  );
}
