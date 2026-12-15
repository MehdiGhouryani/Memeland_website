"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_LOCALE_COOKIE_NAME } from "@/lib/i18n/admin-locale";
import { getAdminMessages } from "@/lib/i18n/admin-messages";
import type { SupportedLocale } from "@/lib/i18n/locales";

export function AdminLanguageToggle({ initialLocale }: { initialLocale: SupportedLocale }) {
  const router = useRouter();
  const [locale, setLocale] = useState(initialLocale);
  const messages = getAdminMessages(locale);

  function toggleLanguage() {
    const nextLocale: SupportedLocale = locale === "en" ? "fa" : "en";
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = ADMIN_LOCALE_COOKIE_NAME + "=" + nextLocale
      + "; Path=/admin; Max-Age=31536000; SameSite=Lax" + secure;
    document.documentElement.lang = nextLocale;
    document.documentElement.dir = nextLocale === "fa" ? "rtl" : "ltr";
    setLocale(nextLocale);
    router.refresh();
  }

  const label = locale === "en"
    ? messages.language.switchToPersian
    : messages.language.switchToEnglish;
  const targetLabel = locale === "en"
    ? messages.language.persianTarget
    : messages.language.englishTarget;
  const compactLabel = locale === "en"
    ? messages.language.persianCompact
    : messages.language.englishCompact;
  const accessibleLabel = targetLabel + " (" + compactLabel + ") — " + label;

  return (
    <button
      type="button"
      className="admin-language-toggle"
      aria-label={accessibleLabel}
      title={label}
      onClick={toggleLanguage}
    >
      <span className="admin-language-toggle__full" aria-hidden="true">
        {locale === "en" ? messages.language.persianTarget : messages.language.englishTarget}
      </span>
      <span className="admin-language-toggle__short" aria-hidden="true" dir="ltr">
        {locale === "en" ? messages.language.persianCompact : messages.language.englishCompact}
      </span>
    </button>
  );
}
