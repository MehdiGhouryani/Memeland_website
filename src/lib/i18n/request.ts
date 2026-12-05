import "server-only";

import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  LOCALE_HEADER_NAME,
  type SupportedLocale,
} from "./locales";

/** Resolves the locale assigned by the trusted Next.js Proxy routing layer. */
export async function getRequestLocale(): Promise<SupportedLocale> {
  const requestLocale = (await headers()).get(LOCALE_HEADER_NAME);
  return isSupportedLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
}
