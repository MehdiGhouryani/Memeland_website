import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_HEADER_NAME,
  LOCALE_SIGNATURE_HEADER_NAME,
  stripLocalePrefix,
} from "./lib/i18n/locales";
import { readTrustedLocale, signLocale } from "./lib/i18n/trusted-locale";

export function proxy(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  const isEnglishPath = /^\/en(?:\/|$)/.test(pathname);
  const isPersianAlias = /^\/fa(?:\/|$)/.test(pathname);
  const isAdminPath = /^\/admin(?:\/|$)/.test(pathname);
  const inheritedLocale = readTrustedLocale(request.headers);
  const locale = isAdminPath
    ? "en"
    : isEnglishPath
      ? "en"
      : inheritedLocale ?? DEFAULT_LOCALE;

  if (isPersianAlias) {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.pathname = stripLocalePrefix(pathname);
    return NextResponse.redirect(canonicalUrl, 308);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER_NAME, locale);
  requestHeaders.set(LOCALE_SIGNATURE_HEADER_NAME, signLocale(locale));

  if (isEnglishPath) {
    const rewrittenUrl = request.nextUrl.clone();
    rewrittenUrl.pathname = stripLocalePrefix(pathname);
    return NextResponse.rewrite(rewrittenUrl, { request: { headers: requestHeaders } });
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"],
};
