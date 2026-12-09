import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminSourceReference } from "@/modules/content/article-service";
import { SourceReferenceMetadataForm } from "./source-reference-metadata-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Source usage | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type SourceUsagePageKey =
  | "articlesPage"
  | "opportunitiesPage"
  | "updatesPage"
  | "callsPage"
  | "performancePage";

type SourceUsagePages = Record<SourceUsagePageKey, number>;
type PageProps = {
  params: Promise<{ sourceReferenceId: string }>;
  searchParams: Promise<Partial<Record<SourceUsagePageKey, string>>>;
};

type UsageGroup = {
  id: string;
  pageParam: SourceUsagePageKey;
  title: string;
  description: string;
  items: Array<{ id: string; label: string; detail: string; href?: string }>;
  page: number;
  hasMore: boolean;
};

function parseUsagePage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

function sourceUsagePageHref(
  sourceReferenceId: string,
  group: Pick<UsageGroup, "id" | "pageParam">,
  page: number,
  pages: SourceUsagePages,
) {
  const nextPages = { ...pages, [group.pageParam]: page };
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(nextPages)) {
    if (value > 1) query.set(key, String(value));
  }
  const search = query.toString();
  return `/admin/sources/${encodeURIComponent(sourceReferenceId)}${search ? `?${search}` : ""}#usage-${group.id}`;
}

function UsageSection({
  group,
  sourceReferenceId,
  pages,
}: {
  group: UsageGroup;
  sourceReferenceId: string;
  pages: SourceUsagePages;
}) {
  return (
    <section id={`usage-${group.id}`} className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{group.title}</h2>
          <p className="muted mt-1 text-xs">{group.description}</p>
        </div>
        <span className="muted text-xs">
          {group.items.length}{group.hasMore ? "+" : ""} shown · Page {group.page}
        </span>
      </div>
      {group.items.length === 0 ? (
        <p className="muted text-sm">
          {group.page > 1 ? "No visible usage on this page." : "No visible usage."}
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
      {(group.page > 1 || group.hasMore) ? (
        <nav className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4"
          aria-label={`${group.title} usage pagination`}>
          {group.page > 1 ? (
            <Link
              href={sourceUsagePageHref(sourceReferenceId, group, group.page - 1, pages)}
              rel="prev"
              className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold"
            >
              ← Previous
            </Link>
          ) : <span />}
          <span className="muted text-[10px]">Page {group.page}</span>
          {group.hasMore ? (
            <Link
              href={sourceUsagePageHref(sourceReferenceId, group, group.page + 1, pages)}
              rel="next"
              className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold"
            >
              Next →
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
  const [{ sourceReferenceId }, query] = await Promise.all([params, searchParams]);
  const pages: SourceUsagePages = {
    articlesPage: parseUsagePage(query.articlesPage),
    opportunitiesPage: parseUsagePage(query.opportunitiesPage),
    updatesPage: parseUsagePage(query.updatesPage),
    callsPage: parseUsagePage(query.callsPage),
    performancePage: parseUsagePage(query.performancePage),
  };

  let result: Awaited<ReturnType<typeof getAdminSourceReference>>;
  try {
    result = await getAdminSourceReference(sourceReferenceId, pages);
  } catch {
    notFound();
  }

  const { source, usage } = result;
  const groups: UsageGroup[] = [
    { id: "articles", pageParam: "articlesPage", title: "Articles", description: "Article translations linked to this evidence source.", items: usage.articles.items, page: usage.articles.page, hasMore: usage.articles.hasMore },
    { id: "opportunities", pageParam: "opportunitiesPage", title: "Opportunities", description: "Opportunity translations linked to this evidence source.", items: usage.opportunities.items, page: usage.opportunities.page, hasMore: usage.opportunities.hasMore },
    { id: "updates", pageParam: "updatesPage", title: "Opportunity updates", description: "Update translations linked to this evidence source.", items: usage.updates.items, page: usage.updates.page, hasMore: usage.updates.hasMore },
    { id: "calls", pageParam: "callsPage", title: "Calls", description: "Public and Alpha Plus Calls linked to this evidence source.", items: usage.calls.items, page: usage.calls.page, hasMore: usage.calls.hasMore },
  ];
  if (result.canSeePerformanceUsage) {
    groups.push({
      id: "performance",
      pageParam: "performancePage",
      title: "Performance records",
      description: "Performance records linked to this evidence source.",
      items: usage.performance.items,
      page: usage.performance.page,
      hasMore: usage.performance.hasMore,
    });
  }

  return (
    <main className="min-h-screen">
      <section className="container max-w-6xl py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">EVIDENCE LIBRARY · USAGE DISCOVERY</p>
            <h1 className="mt-2 text-2xl font-semibold">{source.title}</h1>
            <p className="muted mt-2 text-xs">{source.publisher ?? "Publisher not recorded"} · Added by {source.addedBy?.displayName ?? "Former admin"}</p>
            <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block break-all text-xs text-[var(--accent)] hover:underline">{source.canonicalUrl}</a>
            <p className="muted mt-2 text-[10px]">
              {source.publishedAt ? `Published ${new Date(source.publishedAt).toLocaleDateString("en")} · ` : ""}
              Retrieved {new Date(source.retrievedAt).toLocaleDateString("en")}
            </p>
          </div>
          <Link href="/admin/sources" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">BACK TO SOURCES</Link>
        </div>

        {adminUser.role === "OWNER" ? (
          <SourceReferenceMetadataForm source={source} />
        ) : (
          <p className="muted mb-7 text-xs">Shared Source metadata corrections are restricted to Owners.</p>
        )}

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <UsageSection key={group.id} group={group} sourceReferenceId={sourceReferenceId} pages={pages} />
          ))}
        </div>
      </section>
    </main>
  );
}
