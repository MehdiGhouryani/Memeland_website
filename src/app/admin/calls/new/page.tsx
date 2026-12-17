import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { listCallOpportunities, telegramIntake } from "@/modules/content/call-service";
import { CallEditor } from "@/modules/content/call-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New Call / Setup | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<{ opportunityId?: string; submission?: string }> };

export default async function NewCallPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const intake = params.submission ? (await telegramIntake(params.submission))[0] : null;
  if (params.submission && !intake) notFound();
  if (intake?.callId) redirect("/admin/calls/" + intake.callId);
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const [opportunities, sources] = await Promise.all([
    listCallOpportunities(),
    listSourceOptions({ page: 1, pageSize: 50 }),
  ]);

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href="/admin/calls" className="text-xs text-[var(--accent)]">← CALLS & SETUPS</Link>
        <p className="eyebrow mb-3 mt-8">{t("PRIVATE SETUP DRAFT")}</p>
        <h1 className="section-title mb-3">{t("Create a call / setup")}</h1>
        <p className="muted mb-8 text-sm leading-7">Create a separate setup under a token project. Drafts are private; nothing is public until an OWNER independently approves and issues the call.</p>
        {opportunities.length === 0 ? (
          <div className="panel p-8">
            <h2 className="text-xl">{t("No published token projects are available.")}</h2>
            <p className="muted mt-3 text-sm leading-7">{t("Publish a verified TOKEN project first. Calls are not attached to an unclassified research record.")}</p>
            <Link href="/admin/projects" className="text-link mt-6 inline-flex">{t("OPEN PROJECTS ↗")}</Link>
          </div>
        ) : (
          <CallEditor
            intake={intake}
            opportunities={opportunities}
            sources={sources.items}
            sourcesHasMore={sources.hasMore}
            allowAlphaPlus={adminUser.role === "OWNER"}
            initialProjectId={params.opportunityId}
          />
        )}
      </section>
    </main>
  );
}
