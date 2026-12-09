export const SUPPORTED_LOCALES = ["en", "fa"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type PublishedLocaleSlug = Readonly<{ locale: SupportedLocale; slug: string }>;
export type LanguageSwitchLinks = Readonly<Record<SupportedLocale, string>>;
type TextDirection = "ltr" | "rtl";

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


/** Build hreflang targets only from real, published sibling translations. */
export function getPublishedLocaleAlternates(
  translations: readonly PublishedLocaleSlug[],
  pathForSlug: (slug: string) => string,
): Partial<Record<SupportedLocale, string>> {
  const alternates: Partial<Record<SupportedLocale, string>> = {};
  for (const translation of translations) {
    if (alternates[translation.locale]) continue;
    alternates[translation.locale] = localizePathname(
      pathForSlug(translation.slug),
      translation.locale,
    );
  }
  return alternates;
}

/**
 * Build a complete language-switch map. Missing translations lead to the
 * localized content directory rather than reusing a potentially unrelated slug.
 */
export function getPublishedLocaleSwitchLinks(
  translations: readonly PublishedLocaleSlug[],
  pathForSlug: (slug: string) => string,
  fallbackPath: string,
): LanguageSwitchLinks {
  const links = {} as Record<SupportedLocale, string>;
  for (const locale of SUPPORTED_LOCALES) {
    const translation = translations.find((item) => item.locale === locale);
    links[locale] = localizePathname(
      translation ? pathForSlug(translation.slug) : fallbackPath,
      locale,
    );
  }
  return links;
}
