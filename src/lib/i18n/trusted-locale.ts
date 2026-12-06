import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { isSupportedLocale, LOCALE_HEADER_NAME, LOCALE_SIGNATURE_HEADER_NAME, type SupportedLocale } from "./locales";

const LOCAL_DEVELOPMENT_SECRET = "memeland-locale-signing-secret-for-local-development-only";

function signatureFor(locale: SupportedLocale): string {
  const key = env.AUTH_SECRET ?? LOCAL_DEVELOPMENT_SECRET;
  return createHmac("sha256", key)
    .update("memeland:trusted-locale:v1:" + locale)
    .digest("base64url");
}

/** Signs locale metadata so an incoming browser header cannot impersonate Proxy output. */
export function signLocale(locale: SupportedLocale): string {
  return signatureFor(locale);
}

/** Accepts locale metadata only when it carries a valid server-generated signature. */
export function readTrustedLocale(headers: Headers): SupportedLocale | null {
  const locale = headers.get(LOCALE_HEADER_NAME);
  const supplied = headers.get(LOCALE_SIGNATURE_HEADER_NAME);
  if (!isSupportedLocale(locale) || !supplied) return null;

  const expected = signatureFor(locale);
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  if (suppliedBytes.length !== expectedBytes.length) return null;
  return timingSafeEqual(suppliedBytes, expectedBytes) ? locale : null;
}
