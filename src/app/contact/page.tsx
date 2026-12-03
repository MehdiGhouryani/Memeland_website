import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";

export const metadata: Metadata = {
  title: "Contact",
  description: "Official contact information for the MEMELAND research and editorial team.",
  alternates: { canonical: "/contact" },
  robots: { index: false, follow: true },
};

export default function ContactPage() {
  return (
    <PageFrame
      eyebrow="CONTACT"
      title="Start a conversation."
      description="MEMELAND is preparing its official contact channels. Verified contact information will be published here before launch."
    >
      <div className="panel p-8 md:p-12">
        <p className="eyebrow">GENERAL ENQUIRIES</p>
        <h2 className="mt-5 text-2xl">Contact details coming soon.</h2>
        <p className="muted mt-3 max-w-xl text-sm leading-7">
          We will publish a verified official address and response expectations here. No placeholder address is used.
        </p>
      </div>
    </PageFrame>
  );
}
