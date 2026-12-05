import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "About",
  description: "Meet MEMELAND: a DEX opportunity-intelligence brand shaped by meme culture, trading analysis and risk awareness.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <PageFrame
      eyebrow="ABOUT MEMELAND"
      title="Meme-native curiosity. Market-aware discipline."
      description="MEMELAND follows the fast-moving DEX landscape: discovering emerging tokens and narratives, studying trading setups, tracking mid-term ideas and keeping risk in view."
    >
      <div className="grid gap-8 md:grid-cols-3">
        {[
          ["Early discovery", "Look beyond the ticker: understand the narrative, token identity and the reasons an opportunity is attracting attention."],
          ["Setup discipline", "Separate a market idea from a trading plan. Make timing, targets and invalidation clear."],
          ["Honest performance", "Distinguish price movement, tracked setups and actual execution. Never imply a result that the evidence cannot support."],
        ].map(([title, body]) => (
          <article key={title} className="border-t border-[var(--line)] pt-6">
            <h2 className="text-xl">{title}</h2>
            <p className="muted mt-3 text-sm leading-7">{body}</p>
          </article>
        ))}
      </div>
      <p className="muted mt-12 text-xs">
        MEMELAND combines the speed and creativity of meme culture with a deliberate approach to market context and risk. Official team details and community links will be added only after verification.
      </p>
    </PageFrame>
  );
}
