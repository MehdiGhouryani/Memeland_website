import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Performance",
  description: "An introduction to MemeLand's approach to transparent performance reporting.",
  path: "/track-record",
  indexable: false,
});

export default function TrackRecordPage() {
  return (
    <PageFrame
      eyebrow="PERFORMANCE"
      title="A clear view of results."
      description="This section introduces how MemeLand approaches the review of market ideas and published calls."
    >
      <div className="panel max-w-2xl p-8 md:p-10">
        <h2 className="text-xl font-semibold">Clarity before numbers.</h2>
        <p className="muted mt-3 text-sm leading-7">
          Performance figures will only be shown when there is enough verified information to explain them clearly.
        </p>
      </div>
    </PageFrame>
  );
}
