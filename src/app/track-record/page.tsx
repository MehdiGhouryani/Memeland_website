import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Performance",
  description: "A transparent view of calls and setups, with clear definitions, evidence, methodology and limitations.",
  path: "/track-record",
  indexable: false,
});

export default function TrackRecordPage() {
  return (
    <PageFrame
      eyebrow="PERFORMANCE TRANSPARENCY"
      title="Measure the setup. Never overstate the result."
      description="A token reaching a later high is not the same as an executable setup or a member's realised return. Any published result must state what was measured and how."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel p-8">
          <p className="eyebrow">CALCULATION STANDARD</p>
          <h2 className="mt-5 text-xl">Evidence before performance claims.</h2>
          <p className="muted mt-3 text-sm leading-7">
            The methodology proposal is still awaiting owner approval. No aggregate performance figure is published under an unapproved calculation policy.
          </p>
        </div>
        <div className="panel p-8">
          <p className="eyebrow">VERIFIED RECORDS</p>
          <h2 className="mt-5 text-xl">No approved performance records published yet.</h2>
          <p className="muted mt-3 text-sm leading-7">
            Maximum price movement, paper-signal outcomes and actual execution returns will be reported separately. Incomplete or unverified records will not be presented as realised results.
          </p>
        </div>
      </div>
    </PageFrame>
  );
}
