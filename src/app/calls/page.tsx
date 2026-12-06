import { redirect } from "next/navigation";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;
type PageProps = { searchParams: Promise<SearchParams> };

/** Preserve old Call archive URLs while making /market the single listing entry point. */
export default async function CallsPage({ searchParams }: PageProps) {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    }
  }

  const search = query.toString();
  redirect(search
    ? localizePathname("/market", locale) + "?" + search
    : localizePathname("/market", locale) + "?channel=PUBLIC");
}
