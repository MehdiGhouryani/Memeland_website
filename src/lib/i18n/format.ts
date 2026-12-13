import { LOCALE_CONFIG, type SupportedLocale } from "./locales";

export function formatDate(
  locale: SupportedLocale,
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(LOCALE_CONFIG[locale].intlLocale, {
    timeZone: "UTC",
    ...options,
  }).format(typeof value === "string" ? new Date(value) : value);
}

const counts = {
  fa: new Intl.NumberFormat(LOCALE_CONFIG.fa.intlLocale),
  en: new Intl.NumberFormat(LOCALE_CONFIG.en.intlLocale),
};

export function formatCount(locale: SupportedLocale, count: number) {
  return counts[locale].format(count);
}
