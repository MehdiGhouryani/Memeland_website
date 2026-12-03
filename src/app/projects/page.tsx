import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = {
  title: "Projects",
  description: "Research coverage of digital-asset projects, theses, catalysts, and risks.",
  alternates: { canonical: "/projects" },
  robots: { index: false, follow: true },
};

export default function ProjectsPage() {
  return (
    <PageFrame
      eyebrow="PROJECT INTELLIGENCE"
      title="Context before conclusions."
      description="Structured research on selected projects, their underlying theses, catalysts, uncertainties, and risk factors. Coverage is not an endorsement."
    >
      <div className="panel p-8 md:p-12">
        <p className="eyebrow">COVERAGE DIRECTORY</p>
        <h2 className="mt-5 text-2xl">Project coverage is being prepared.</h2>
        <p className="muted mt-3 max-w-xl text-sm leading-7">
          No projects are currently published. Profiles will be displayed only after research review and editorial approval.
        </p>
      </div>
    </PageFrame>
  );
}
