import { isSupportedLocale, type SupportedLocale } from "./locales";

export const ADMIN_LOCALE_COOKIE_NAME = "memeland_admin_locale";
export const ADMIN_LOCALE_HEADER_NAME = "x-memeland-admin-locale";
export const DEFAULT_ADMIN_LOCALE: SupportedLocale = "en";

export function resolveAdminLocale(value: unknown): SupportedLocale {
  return isSupportedLocale(value) ? value : DEFAULT_ADMIN_LOCALE;
}
