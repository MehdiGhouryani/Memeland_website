export const SUPPORTED_LOCALES = ["en", "fa"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type TextDirection = "ltr" | "rtl";

export const DEFAULT_LOCALE: SupportedLocale = "fa";
export const LOCALE_HEADER_NAME = "x-memeland-locale";
export const LOCALE_SIGNATURE_HEADER_NAME = "x-memeland-locale-signature";

export const LOCALE_CONFIG = {
  en: {
    label: "English",
    shortLabel: "EN",
    htmlLang: "en",
    intlLocale: "en-US",
    direction: "ltr",
    routePrefix: "/en",
  },
  fa: {
    label: "فارسی",
    shortLabel: "فا",
    htmlLang: "fa",
    intlLocale: "fa-IR",
    direction: "rtl",
    routePrefix: "",
  },
} as const satisfies Record<SupportedLocale, {
  label: string;
  shortLabel: string;
  htmlLang: string;
  intlLocale: string;
  direction: TextDirection;
  routePrefix: string;
}>;

const supportedLocaleSet: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === "string" && supportedLocaleSet.has(value);
}

export function getLocaleDirection(locale: SupportedLocale): TextDirection {
  return LOCALE_CONFIG[locale].direction;
}

export function getLocaleFromPathname(pathname: string): SupportedLocale {
  const firstSegment = pathname.split("/").filter(Boolean)[0] ?? "";
  return firstSegment === "en" ? "en" : DEFAULT_LOCALE;
}

/** Removes a locale prefix while preserving the remaining path. */
export function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : "/" + pathname;
  const match = normalized.match(/^\/(en|fa)(?=\/|$)/);
  if (!match) return normalized || "/";
  const remainder = normalized.slice(match[0].length);
  return remainder ? (remainder.startsWith("/") ? remainder : "/" + remainder) : "/";
}

/** Persian is unprefixed; English uses the stable /en prefix. */
export function localizePathname(pathname: string, locale: SupportedLocale): string {
  const unlocalized = stripLocalePrefix(pathname);
  const normalized = unlocalized.startsWith("/") ? unlocalized : "/" + unlocalized;
  if (locale === DEFAULT_LOCALE) return normalized || "/";
  return normalized === "/" ? LOCALE_CONFIG[locale].routePrefix : LOCALE_CONFIG[locale].routePrefix + normalized;
}
