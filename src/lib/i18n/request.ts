import "server-only";

import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  type SupportedLocale,
} from "./locales";
import { ADMIN_LOCALE_HEADER_NAME } from "./admin-locale";
import { readTrustedLocale } from "./trusted-locale";

/** Resolves only locale metadata signed by the trusted Next.js Proxy routing layer. */
export async function getRequestLocale(): Promise<SupportedLocale> {
  return readTrustedLocale(await headers()) ?? DEFAULT_LOCALE;
}

/** Reads the separate Admin UI preference injected by the trusted Proxy layer. */
export async function getRequestAdminLocale(): Promise<SupportedLocale | null> {
  const locale = (await headers()).get(ADMIN_LOCALE_HEADER_NAME);
  return isSupportedLocale(locale) ? locale : null;
}
