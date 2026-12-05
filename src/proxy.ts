import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  LOCALE_HEADER_NAME,
  stripLocalePrefix,
} from "./lib/i18n/locales";

export function proxy(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  const isEnglishPath = /^\/en(?:\/|$)/.test(pathname);
  const isPersianAlias = /^\/fa(?:\/|$)/.test(pathname);
  const isAdminPath = /^\/admin(?:\/|$)/.test(pathname);
  const forwardedLocale = request.headers.get(LOCALE_HEADER_NAME);
  const locale = isAdminPath
    ? "en"
    : isEnglishPath
      ? "en"
      : isSupportedLocale(forwardedLocale)
        ? forwardedLocale
        : DEFAULT_LOCALE;

  if (isPersianAlias) {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.pathname = stripLocalePrefix(pathname);
    return NextResponse.redirect(canonicalUrl, 308);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER_NAME, locale);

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
