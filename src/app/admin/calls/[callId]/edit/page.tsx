import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { getAdminCall } from "@/modules/content/call-service";
import { CallEditor } from "@/modules/content/call-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit Call draft | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ callId: string }> };

export default async function EditCallPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const { callId } = await params;
  let call;
  try {
    call = await getAdminCall(callId);
  } catch {
    notFound();
  }
  if (call.status !== "DRAFT") redirect(`/admin/calls/${callId}`);
  const sources = await listSourceOptions({ page: 1, pageSize: 50 });
  const availableSources = new Map<string, { id: string; title: string; publisher: string | null }>(
    sources.items.map((source) => [source.id, { id: source.id, title: source.title, publisher: source.publisher }] as const),
  );
  for (const source of call.sources) {
    availableSources.set(source.id, { id: source.id, title: source.title, publisher: source.publisher });
  }
  const opportunities = [{
    projectId: call.projectId,
    name: call.opportunity.name,
    symbol: call.opportunity.symbol,
    chainId: call.opportunity.chainId,
    contractAddress: call.opportunity.contractAddress,
  }];

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/calls/${callId}`} className="text-xs text-[var(--accent)]">← CALL / SETUP</Link>
        <p className="eyebrow mb-3 mt-8">{t("REVISION CONTROLLED")}</p>
        <h1 className="section-title mb-8">{t("Edit call draft")}</h1>
        <CallEditor
          opportunities={opportunities}
          sources={[...availableSources.values()]}
          sourcesHasMore={sources.hasMore}
          allowAlphaPlus={adminUser.role === "OWNER"}
          initial={{
            id: call.id,
            projectId: call.projectId,
            setupNumber: call.setupNumber,
            slug: call.slug,
            deliveryType: call.deliveryType,
            horizon: call.horizon,
            visibility: call.visibility,
            title: call.title,
            thesis: call.thesis,
            entryMin: call.entryMin,
            entryMax: call.entryMax,
            quoteSymbol: call.quoteSymbol,
            targetLevels: call.targetLevels,
            invalidationPrice: call.invalidationPrice,
            invalidationRule: call.invalidationRule,
            riskLevel: call.riskLevel,
            sourceReferenceIds: call.sources.map((source) => source.id),
          }}
        />
      </section>
    </main>
  );
}
