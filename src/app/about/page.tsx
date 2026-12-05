import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "About",
  description: "A short introduction to MEMELAND and its perspective on meme culture and DEX markets.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <PageFrame
      eyebrow="ABOUT MEMELAND"
      title="Meme culture. Market curiosity."
      description="MEMELAND is a DEX market research brand exploring opportunities, calls and ideas across the wider ecosystem."
    >
      <div className="panel max-w-3xl p-8 md:p-10">
        <p className="text-base leading-8">
          The aim is simple: present market topics clearly, add useful context and keep uncertainty in view.
        </p>
        <p className="muted mt-5 text-sm leading-7">
          This website is an introduction to MEMELAND and the areas the brand focuses on.
        </p>
      </div>
    </PageFrame>
  );
}
