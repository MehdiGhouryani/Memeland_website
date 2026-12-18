import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "./lib/env";
import {
  DEFAULT_LOCALE,
  LOCALE_HEADER_NAME,
  LOCALE_SIGNATURE_HEADER_NAME,
  stripLocalePrefix,
} from "./lib/i18n/locales";
import { readTrustedLocale, signLocale } from "./lib/i18n/trusted-locale";
import {
  ADMIN_LOCALE_COOKIE_NAME,
  ADMIN_LOCALE_HEADER_NAME,
  resolveAdminLocale,
} from "./lib/i18n/admin-locale";

function createContentSecurityPolicy(nonce: string): string {
  const isDevelopment = env.NODE_ENV === "development";
  const scriptSources = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  const styleSources = ["'self'", `'nonce-${nonce}'`];
  const connectSources = ["'self'"];

  if (isDevelopment) {
    scriptSources.push("'unsafe-eval'");
    styleSources.push("'unsafe-inline'");
    connectSources.push("ws:", "wss:");
  }

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "script-src-attr 'none'",
    `style-src ${styleSources.join(" ")}`,
    // Next/Image uses presentation-only style attributes for intrinsic image sizing.
    // Keep this separate from nonce-protected style elements and block inline handlers.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSources.join(" ")}`,
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join("; ");
}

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

  // Generate a fresh nonce per HTML response; the request HTML must never be cached with a reused nonce.
  const nonce = randomBytes(16).toString("base64");
  const contentSecurityPolicy = createContentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER_NAME, locale);
  requestHeaders.set(LOCALE_SIGNATURE_HEADER_NAME, signLocale(locale));
  requestHeaders.delete(ADMIN_LOCALE_HEADER_NAME);
  if (isAdminPath) {
    requestHeaders.set(
      ADMIN_LOCALE_HEADER_NAME,
      resolveAdminLocale(request.cookies.get(ADMIN_LOCALE_COOKIE_NAME)?.value),
    );
  }
  requestHeaders.set("x-nonce", nonce);
  // Next.js reads the request CSP header and attaches the nonce to its own inline scripts/styles.
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const response = isEnglishPath
    ? (() => {
        const rewrittenUrl = request.nextUrl.clone();
        // Next listens on HTTP behind TLS termination. Keep internal rewrites on
        // that listener even when X-Forwarded-Proto describes public HTTPS.
        rewrittenUrl.protocol = "http:";
        rewrittenUrl.pathname = stripLocalePrefix(pathname);
        return NextResponse.rewrite(rewrittenUrl, { request: { headers: requestHeaders } });
      })()
    : NextResponse.next({ request: { headers: requestHeaders } });

  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  return response;
}

export const config = {
  matcher: ["/((?!api(?:/|$)|_next(?:/|$)|.*\\..*).*)"],
};
