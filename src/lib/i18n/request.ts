import "server-only";

import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  type SupportedLocale,
} from "./locales";
import { readTrustedLocale } from "./trusted-locale";

/** Resolves only locale metadata signed by the trusted Next.js Proxy routing layer. */
export async function getRequestLocale(): Promise<SupportedLocale> {
  return readTrustedLocale(await headers()) ?? DEFAULT_LOCALE;
}
