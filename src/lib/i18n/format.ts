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
