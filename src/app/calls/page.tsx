import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Calls & Setups",
  description: "How MEMELAND structures trading calls, setups, timing, risk and follow-up. Public call history will appear only when it is supported by a verifiable record.",
  path: "/calls",
  indexable: false,
});

export default function CallsPage() {
  return (
    <PageFrame
      eyebrow="CALLS & SETUPS"
      title="A ticker is not a trade plan."
      description="A trading setup needs context: why it is being watched, when it was shared, what would confirm it, where the idea is invalidated and how later changes are recorded."
    >
      <div className="panel p-8 md:p-12">
        <p className="eyebrow">PUBLIC CALL HISTORY</p>
        <h2 className="mt-5 text-2xl">No public calls are published here yet.</h2>
        <p className="muted mt-4 max-w-2xl text-sm leading-7">
          The public call archive is being structured separately from opportunity profiles and editorial articles. It will show a setup only when its original issue time, terms, visibility and review status can be represented accurately. This page does not display private Alpha Plus calls.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/projects" className="button-primary">EXPLORE OPPORTUNITIES ↗</Link>
          <Link href="/about" className="button-secondary">HOW MEMELAND WORKS</Link>
        </div>
      </div>
      <aside className="panel mt-6 p-6">
        <p className="eyebrow">RISK NOTE</p>
        <p className="muted mt-3 text-xs leading-6">
          Newly launched tokens and DEX positions can be extremely volatile or illiquid. A quoted price move does not prove that a setup was executable or that a member achieved the same result.
        </p>
      </aside>
    </PageFrame>
  );
}
