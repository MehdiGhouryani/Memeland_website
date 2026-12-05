import { getMessages } from "@/lib/i18n/messages";
import type { SupportedLocale } from "@/lib/i18n/locales";

export function getOpportunityTypeLabel(value: string, locale: SupportedLocale): string {
  const copy = getMessages(locale).opportunities;
  switch (value) {
    case "TOKEN": return copy.token;
    case "PROTOCOL": return copy.protocol;
    case "PRODUCT": return copy.product;
    case "NARRATIVE": return copy.narrative;
    default: return copy.unclassified;
  }
}
