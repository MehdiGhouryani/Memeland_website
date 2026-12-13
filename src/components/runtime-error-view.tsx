"use client";

import Link from "next/link";
import { BrandMark, BrandWordmark } from "@/components/brand-mark";
import { runtimeMessages } from "@/lib/i18n/runtime-messages";
import { localizePathname, LOCALE_CONFIG, type SupportedLocale } from "@/lib/i18n/locales";

export function RuntimeErrorView({
  locale,
  onRetry,
}: {
  locale: SupportedLocale;
  onRetry: () => void;
}) {
  const copy = runtimeMessages[locale];

  return (
    <main
      className="runtime-error"
      role="alert"
      lang={LOCALE_CONFIG[locale].htmlLang}
      dir={LOCALE_CONFIG[locale].direction}
    >
      <section className="runtime-error__panel">
        <div className="runtime-error__brand">
          <BrandMark />
          <BrandWordmark />
        </div>
        <p className="eyebrow">{copy.errorEyebrow}</p>
        <h1 className="runtime-error__title">{copy.errorTitle}</h1>
        <p className="runtime-error__description">{copy.errorDescription}</p>
        <div className="runtime-error__actions">
          <button type="button" className="button-primary" onClick={onRetry}>
            {copy.retry}
          </button>
          <Link href={localizePathname("/", locale)} className="button-secondary">
            {copy.backHome}
          </Link>
        </div>
      </section>
    </main>
  );
}
