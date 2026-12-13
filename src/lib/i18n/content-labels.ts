import type { PublicCallSummary } from "@/modules/content/public-call-dal";
import { formatCount } from "./format";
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

export function sourceCountLabel(locale: SupportedLocale, count: number) {
  const copy = getMessages(locale).research;
  return formatCount(locale, count) + " " + (count === 1 ? copy.source : copy.sources);
}

export function callCardLabels(locale: SupportedLocale, call: Pick<PublicCallSummary, "riskLevel" | "horizon">) {
  const copy = getMessages(locale).calls;
  const level = copy.risks[call.riskLevel];
  return {
    horizon: call.horizon === "SHORT_TERM" ? copy.horizons.short : copy.horizons.mid,
    risk: locale === "fa" ? copy.riskLevelLabel + " " + level : level + " " + copy.riskLevelLabel.toLowerCase(),
  };
}
