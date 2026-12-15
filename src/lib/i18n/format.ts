import { LOCALE_CONFIG, type SupportedLocale } from "./locales";

type DateOptions = { dateStyle: "medium" | "long"; timeStyle?: "short" };

// Only two languages and four presets. Never store dates or user data.
const dates = new Map<string, Intl.DateTimeFormat>();

export function formatDate(
  locale: SupportedLocale,
  value: string | Date,
  { dateStyle, timeStyle }: DateOptions = { dateStyle: "medium" },
): string {
  const key = locale + ":" + dateStyle + ":" + (timeStyle ?? "");
  let formatter = dates.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE_CONFIG[locale].intlLocale, {
      dateStyle, timeStyle, timeZone: "UTC",
    });
    dates.set(key, formatter);
  }
  return formatter.format(typeof value === "string" ? new Date(value) : value);
}

export function formatUtcDateTime(value: string | Date, locale: SupportedLocale = "en") {
  return formatDate(locale, value, { dateStyle: "medium", timeStyle: "short" }) + " UTC";
}

const counts: Partial<Record<SupportedLocale, Intl.NumberFormat>> = {};

export function formatCount(locale: SupportedLocale, count: number) {
  const formatter = counts[locale] ??= new Intl.NumberFormat(LOCALE_CONFIG[locale].intlLocale);
  return formatter.format(count);
}
