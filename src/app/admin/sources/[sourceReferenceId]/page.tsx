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

type PageProps = { params: Promise<{ sourceReferenceId: string }> };

type UsageGroup = {
  title: string;
  description: string;
  items: Array<{ id: string; label: string; detail: string; href?: string }>;
  hasMore: boolean;
};

function UsageSection({ group }: { group: UsageGroup }) {
  return (
    <section className="panel p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{group.title}</h2>
          <p className="muted mt-1 text-xs">{group.description}</p>
        </div>
        <span className="muted text-xs">{group.items.length}{group.hasMore ? "+" : ""}</span>
      </div>
      {group.items.length === 0 ? (
        <p className="muted text-sm">No visible usage.</p>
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
      {group.hasMore ? <p className="muted mt-4 text-[10px]">Showing the 25 most recently updated links.</p> : null}
    </section>
  );
}

export default async function AdminSourceUsagePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const { sourceReferenceId } = await params;
  let result: Awaited<ReturnType<typeof getAdminSourceReference>>;
  try {
    result = await getAdminSourceReference(sourceReferenceId);
  } catch {
    notFound();
  }

  const { source, usage } = result;
  const groups: UsageGroup[] = [
    { title: "Articles", description: "Article translations linked to this evidence source.", items: usage.articles.items, hasMore: usage.articles.hasMore },
    { title: "Opportunities", description: "Opportunity translations linked to this evidence source.", items: usage.opportunities.items, hasMore: usage.opportunities.hasMore },
    { title: "Opportunity updates", description: "Update translations linked to this evidence source.", items: usage.updates.items, hasMore: usage.updates.hasMore },
    { title: "Calls", description: "Public and Alpha Plus Calls linked to this evidence source.", items: usage.calls.items, hasMore: usage.calls.hasMore },
    ...(result.canSeePerformanceUsage ? [
      { title: "Performance records", description: "Performance records linked to this evidence source.", items: usage.performance.items, hasMore: usage.performance.hasMore },
    ] : []),
  ];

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
            <UsageSection key={group.title} group={group} />
          ))}
        </div>
      </section>
    </main>
  );
}
