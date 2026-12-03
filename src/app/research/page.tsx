import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = {
  title: "Research",
  description: "Independent digital-asset market research and editorial perspectives.",
  alternates: { canonical: "/research" },
  robots: { index: false, follow: true },
};

export default function ResearchPage() {
  return (
    <PageFrame
      eyebrow="THE THINKING ROOM"
      title="Research without the noise."
      description="Long-form perspectives, market notes, and educational research. Every published piece will identify its date, scope, sources, and material limitations."
    >
      <div className="panel p-8 md:p-12">
        <p className="eyebrow">PUBLICATION LIBRARY</p>
        <h2 className="mt-5 text-2xl">No research has been published yet.</h2>
        <p className="muted mt-3 max-w-xl text-sm leading-7">
          We are preparing the editorial workflow. Articles will appear here only after review and publication by the MEMELAND team.
        </p>
      </div>
    </PageFrame>
  );
}
