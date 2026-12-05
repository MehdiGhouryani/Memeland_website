import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Contact",
  description: "Contact information for MEMELAND.",
  path: "/contact",
  indexable: false,
});

export default function ContactPage() {
  return (
    <PageFrame
      eyebrow="CONTACT"
      title="Contact MEMELAND."
      description="Official contact details will be shared here once they are confirmed."
    >
      <div className="panel max-w-2xl p-8 md:p-10">
        <h2 className="text-xl font-semibold">Contact information coming soon.</h2>
        <p className="muted mt-3 text-sm leading-7">
          Verified contact channels will be listed on this page.
        </p>
      </div>
    </PageFrame>
  );
}
