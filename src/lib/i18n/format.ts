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

export function formatNumber(
  locale: SupportedLocale,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(LOCALE_CONFIG[locale].intlLocale, options).format(value);
}

export function formatCurrency(
  locale: SupportedLocale,
  value: number,
  currency: string,
  options: Omit<Intl.NumberFormatOptions, "style" | "currency"> = {},
): string {
  return new Intl.NumberFormat(LOCALE_CONFIG[locale].intlLocale, {
    style: "currency",
    currency,
    ...options,
  }).format(value);
}

export function formatPercent(
  locale: SupportedLocale,
  value: number,
  maximumFractionDigits = 1,
): string {
  return new Intl.NumberFormat(LOCALE_CONFIG[locale].intlLocale, {
    style: "percent",
    maximumFractionDigits,
  }).format(value);
}
