import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Contact",
  description: "Official contact information for the MEMELAND team and community.",
  path: "/contact",
  indexable: false,
});

export default function ContactPage() {
  return (
    <PageFrame
      eyebrow="CONTACT"
      title="Start a conversation."
      description="MEMELAND is preparing verified contact and community channels. This page will list official destinations once they are confirmed."
    >
      <div className="panel p-8 md:p-12">
        <p className="eyebrow">OFFICIAL CHANNELS</p>
        <h2 className="mt-5 text-2xl">Verified contact details are being prepared.</h2>
        <p className="muted mt-3 max-w-xl text-sm leading-7">
          We will not publish guessed Telegram, social, email or membership links. Official channels will appear here after their ownership and destination are confirmed.
        </p>
      </div>
    </PageFrame>
  );
}
