import { NextResponse, type NextRequest } from "next/server";
import {
  DEFAULT_LOCALE,
  LOCALE_HEADER_NAME,
  stripLocalePrefix,
} from "./lib/i18n/locales";

export function proxy(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  const isEnglishPath = /^\/en(?:\/|$)/.test(pathname);
  const isPersianAlias = /^\/fa(?:\/|$)/.test(pathname);
  const isAdminPath = /^\/admin(?:\/|$)/.test(pathname);
  const locale = isAdminPath ? "en" : isEnglishPath ? "en" : DEFAULT_LOCALE;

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
    const response = NextResponse.rewrite(rewrittenUrl, { request: { headers: requestHeaders } });
    response.headers.set("x-memeland-proxy-locale", locale);
  response.headers.set("x-memeland-proxy-path", pathname);
    response.headers.set("x-memeland-proxy-path", pathname);
    return response;
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-memeland-proxy-locale", locale);
  return response;
}

export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"],
};
