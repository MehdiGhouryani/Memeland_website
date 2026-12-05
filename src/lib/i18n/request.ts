import "server-only";

import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  LOCALE_HEADER_NAME,
  type SupportedLocale,
} from "./locales";

/**
 * Resolves the locale selected by the trusted routing layer.
 * Until locale-prefixed public routing is enabled, this safely defaults to English.
 */
export async function getRequestLocale(): Promise<SupportedLocale> {
  const requestLocale = (await headers()).get(LOCALE_HEADER_NAME);
  return isSupportedLocale(requestLocale) ? requestLocale : DEFAULT_LOCALE;
}
