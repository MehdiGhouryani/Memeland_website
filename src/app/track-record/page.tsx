import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = {
  title: "Track Record",
  description: "Transparent methodology and approved historical performance records.",
  alternates: { canonical: "/track-record" },
  robots: { index: false, follow: true },
};

export default function TrackRecordPage() {
  return (
    <PageFrame
      eyebrow="ACCOUNTABILITY"
      title="A record should be examined, not advertised."
      description="Performance reporting will include methodology, time period, fees, open and closed positions, sample size, and clear limitations. No outcome is guaranteed."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel p-8">
          <p className="eyebrow">METHODOLOGY</p>
          <h2 className="mt-5 text-xl">Defined before the numbers.</h2>
          <p className="muted mt-3 text-sm leading-7">
            Calculation rules and inclusion criteria will be published before performance summaries are made available.
          </p>
        </div>
        <div className="panel p-8">
          <p className="eyebrow">PUBLIC RECORDS</p>
          <h2 className="mt-5 text-xl">No verified records published.</h2>
          <p className="muted mt-3 text-sm leading-7">
            We will not display estimates, illustrative examples, or incomplete records as actual results.
          </p>
        </div>
      </div>
    </PageFrame>
  );
}
