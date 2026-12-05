import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";
import { CallDirectoryView } from "@/modules/calls/call-directory-view";

export const dynamic = "force-dynamic";

async function loadCalls() {
  return getPublishedCallSummaries({ page: 1, pageSize: 24 });
}

export async function generateMetadata(): Promise<Metadata> {
  const calls = await loadCalls();
  return createPageMetadata({
    title: "Calls",
    description: "Explore MEMELAND's published market setups, original terms and timestamped context.",
    path: "/calls",
    indexable: calls.items.length > 0,
  });
}

export default async function CallsPage() {
  const calls = await loadCalls();

  return (
    <PageFrame
      eyebrow="CALLS & SETUPS"
      title="Market ideas, with context."
      description="Explore published MEMELAND setups and their original trading terms. Each Call has its own timestamp, risk context and invalidation condition."
    >
      <CallDirectoryView calls={calls.items} />
    </PageFrame>
  );
}
