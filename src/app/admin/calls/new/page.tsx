import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminSourceReferences } from "@/modules/content/article-service";
import { listAdminProjects } from "@/modules/content/project-service";
import { CallEditor } from "@/modules/content/call-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New Call / Setup | MEMELAND Admin",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ opportunityId?: string }> };

export default async function NewCallPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const [projectResult, sources] = await Promise.all([
    listAdminProjects({ page: 1, pageSize: 50, status: "PUBLISHED", locale: "en" }),
    listAdminSourceReferences({ page: 1, pageSize: 50 }),
  ]);
  const opportunities = projectResult.items
    .filter((item) => item.opportunityType === "TOKEN" && item.projectStatus !== "ARCHIVED")
    .map((item) => ({
      projectId: item.projectId,
      name: item.name,
      symbol: item.symbol,
      chainId: item.chainId,
      contractAddress: item.contractAddress,
    }));

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-4xl py-14">
        <Link href="/admin/calls" className="text-xs text-[var(--accent)]">← CALLS & SETUPS</Link>
        <p className="eyebrow mb-3 mt-8">PRIVATE SETUP DRAFT</p>
        <h1 className="section-title mb-3">Create a call / setup</h1>
        <p className="muted mb-8 text-sm leading-7">Create a separate setup under a token opportunity. Drafts are private; nothing is public until an OWNER independently approves and issues the call.</p>
        {opportunities.length === 0 ? (
          <div className="panel p-8">
            <h2 className="text-xl">No published token opportunities are available.</h2>
            <p className="muted mt-3 text-sm leading-7">Publish a verified TOKEN opportunity first. Calls are not attached to an unclassified research record.</p>
            <Link href="/admin/projects" className="text-link mt-6 inline-flex">OPEN OPPORTUNITIES ↗</Link>
          </div>
        ) : (
          <CallEditor
            opportunities={opportunities}
            sources={sources.items}
            allowAlphaPlus={adminUser.role === "OWNER"}
            initialProjectId={params.opportunityId}
          />
        )}
      </section>
    </main>
  );
}
