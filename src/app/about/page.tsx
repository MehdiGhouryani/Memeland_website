import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "About",
  description: "MEMELAND's research principles, independence standards, and editorial commitments.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <PageFrame
      eyebrow="ABOUT MEMELAND"
      title="Independent thought for an uncertain world."
      description="MEMELAND is being built around a simple standard: ask better questions, state uncertainty honestly, and make research accountable."
    >
      <div className="grid gap-8 md:grid-cols-3">
        {[
          ["Independence", "Research should be guided by evidence and disclosed assumptions."],
          ["Risk awareness", "Downside, uncertainty, and invalidation belong in the thesis."],
          ["Transparency", "Sources, methodology, revisions, and limitations should be visible."],
        ].map(([title, body]) => (
          <article key={title} className="border-t border-[var(--line)] pt-6">
            <h2 className="text-xl">{title}</h2>
            <p className="muted mt-3 text-sm leading-7">{body}</p>
          </article>
        ))}
      </div>
      <p className="muted mt-12 text-xs">
        Team biographies and organizational details will be added after they are confirmed and approved.
      </p>
    </PageFrame>
  );
}
