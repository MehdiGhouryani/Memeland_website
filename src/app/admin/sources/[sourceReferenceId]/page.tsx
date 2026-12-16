import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminSourceReference } from "@/modules/content/source-reference-service";
import { SourceReferenceMetadataForm } from "./source-reference-metadata-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Source usage | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type SourceUsageCursorKey =
  | "articlesCursor"
  | "opportunitiesCursor"
  | "updatesCursor"
  | "callsCursor"
  | "performanceCursor";

type SourceUsageCursors = Record<SourceUsageCursorKey, string | undefined>;
type PageProps = {
  params: Promise<{ sourceReferenceId: string }>;
  searchParams: Promise<Partial<Record<SourceUsageCursorKey, string | string[]>>>;
};

type UsageItem = { id: string; label: string; detail: string; href?: string };
type UsageGroup = {
  id: string;
  cursorParam: SourceUsageCursorKey;
  title: string;
  description: string;
  items: UsageItem[];
  totalCount: number;
  hasPrevious: boolean;
  hasNext: boolean;
  previousCursor: string | null;
  nextCursor: string | null;
};

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function sourceUsageCursorHref(
  sourceReferenceId: string,
  group: Pick<UsageGroup, "id" | "cursorParam">,
  cursor: string | null,
  cursors: SourceUsageCursors,
) {
  const nextCursors = { ...cursors, [group.cursorParam]: cursor ?? undefined };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(nextCursors)) {
    if (value) query.set(key, value);
  }
  const search = query.toString();
  return `/admin/sources/${encodeURIComponent(sourceReferenceId)}${search ? `?${search}` : ""}#usage-${group.id}`;
}

function UsageSection({
  group,
  sourceReferenceId,
  cursors,
  locale,
  t,
}: {
  group: UsageGroup;
  sourceReferenceId: string;
  cursors: SourceUsageCursors;
  locale: "en" | "fa";
  t: (value: string) => string;
}) {
  return (
    <section id={`usage-${group.id}`} className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t(group.title)}</h2>
          <p className="muted mt-1 text-xs">{t(group.description)}</p>
        </div>
        <span className="muted text-xs">
          {group.totalCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} {t("visible links")} · {group.items.length} {t("shown")}
        </span>
      </div>
      {group.items.length === 0 ? (
        <p className="muted text-sm">
          {group.totalCount > 0 ? t("No records are available at this cursor.") : t("No visible usage.")}
        </p>
      ) : (
        <ul className="space-y-3">
          {group.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3">
              {item.href ? (
                <Link href={item.href} className="text-sm font-medium hover:text-[var(--accent)]">{item.label}</Link>
              ) : (
                <span className="text-sm font-medium">{item.label}</span>
              )}
              <span className="muted text-[10px]">{item.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {(group.hasPrevious || group.hasNext) ? (
        <nav className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4"
          aria-label={`${t(group.title)} ${t("usage pagination")}`}>
          {group.hasPrevious && group.previousCursor ? (
            <Link
              href={sourceUsageCursorHref(sourceReferenceId, group, group.previousCursor, cursors)}
              rel="prev"
              className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold"
            >
              {t("← Previous")}
            </Link>
          ) : <span />}
          <span className="muted text-[10px]">{t("Stable cursor navigation")}</span>
          {group.hasNext && group.nextCursor ? (
            <Link
              href={sourceUsageCursorHref(sourceReferenceId, group, group.nextCursor, cursors)}
              rel="next"
              className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold"
            >
              {t("Next →")}
            </Link>
          ) : <span />}
        </nav>
      ) : null}
    </section>
  );
}

export default async function AdminSourceUsagePage({ params, searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const [{ sourceReferenceId }, query] = await Promise.all([params, searchParams]);
  const cursors: SourceUsageCursors = {
    articlesCursor: firstQueryValue(query.articlesCursor),
    opportunitiesCursor: firstQueryValue(query.opportunitiesCursor),
    updatesCursor: firstQueryValue(query.updatesCursor),
    callsCursor: firstQueryValue(query.callsCursor),
    performanceCursor: firstQueryValue(query.performanceCursor),
  };

  let result: Awaited<ReturnType<typeof getAdminSourceReference>>;
  try {
    result = await getAdminSourceReference(sourceReferenceId, cursors);
  } catch {
    notFound();
  }

  const { source, usage } = result;
  const groups: UsageGroup[] = [
    { id: "articles", cursorParam: "articlesCursor", title: "Articles", description: "Article translations linked to this evidence source.", items: usage.articles.items, totalCount: usage.articles.totalCount, hasPrevious: usage.articles.hasPrevious, hasNext: usage.articles.hasNext, previousCursor: usage.articles.previousCursor, nextCursor: usage.articles.nextCursor },
    { id: "opportunities", cursorParam: "opportunitiesCursor", title: "Projects", description: "Project translations linked to this evidence source.", items: usage.opportunities.items, totalCount: usage.opportunities.totalCount, hasPrevious: usage.opportunities.hasPrevious, hasNext: usage.opportunities.hasNext, previousCursor: usage.opportunities.previousCursor, nextCursor: usage.opportunities.nextCursor },
    { id: "updates", cursorParam: "updatesCursor", title: "Project updates", description: "Update translations linked to this evidence source.", items: usage.updates.items, totalCount: usage.updates.totalCount, hasPrevious: usage.updates.hasPrevious, hasNext: usage.updates.hasNext, previousCursor: usage.updates.previousCursor, nextCursor: usage.updates.nextCursor },
    { id: "calls", cursorParam: "callsCursor", title: "Calls", description: "Public and Alpha Plus Calls linked to this evidence source.", items: usage.calls.items, totalCount: usage.calls.totalCount, hasPrevious: usage.calls.hasPrevious, hasNext: usage.calls.hasNext, previousCursor: usage.calls.previousCursor, nextCursor: usage.calls.nextCursor },
  ];
  if (result.canSeePerformanceUsage) {
    groups.push({
      id: "performance",
      cursorParam: "performanceCursor",
      title: "Performance records",
      description: "Performance records linked to this evidence source.",
      items: usage.performance.items,
      totalCount: usage.performance.totalCount,
      hasPrevious: usage.performance.hasPrevious,
      hasNext: usage.performance.hasNext,
      previousCursor: usage.performance.previousCursor,
      nextCursor: usage.performance.nextCursor,
    });
  }

  return (
    <main className="min-h-screen">
      <section className="container max-w-6xl py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">{t("EVIDENCE LIBRARY · USAGE DISCOVERY")}</p>
            <h1 className="mt-2 text-2xl font-semibold">{source.title}</h1>
            <p className="muted mt-2 text-xs">{source.publisher ?? t("Publisher not recorded")} · {t("Added by")} {source.addedBy?.displayName ?? t("Former admin")}</p>
            <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block break-all text-xs text-[var(--accent)] hover:underline">{source.canonicalUrl}</a>
            <p className="muted mt-2 text-[10px]">
              {source.publishedAt ? `${t("Published")} ${new Date(source.publishedAt).toLocaleDateString(locale === "fa" ? "fa-IR" : "en")} · ` : ""}
              {t("Retrieved")} {new Date(source.retrievedAt).toLocaleDateString(locale === "fa" ? "fa-IR" : "en")}
            </p>
          </div>
          <Link href="/admin/sources" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("BACK TO SOURCES")}</Link>
        </div>

        {adminUser.role === "OWNER" ? (
          <SourceReferenceMetadataForm source={source} />
        ) : (
          <p className="muted mb-7 text-xs">{t("Shared Source metadata corrections are restricted to Owners.")}</p>
        )}

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <UsageSection key={group.id} group={group} sourceReferenceId={sourceReferenceId} cursors={cursors} locale={locale} t={t} />
          ))}
        </div>
      </section>
    </main>
  );
}
