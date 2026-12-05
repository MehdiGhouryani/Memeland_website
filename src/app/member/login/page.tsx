import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageFrame } from "@/components/page-frame";
import { getRequestLocale } from "@/lib/i18n/request";
import { getMessages } from "@/lib/i18n/messages";
import { getCurrentMember } from "@/lib/member-session";
import { MemberLoginForm } from "@/modules/identity/member-login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member sign in | MEMELAND",
  robots: { index: false, follow: false },
};

export default async function MemberLoginPage() {
  if (await getCurrentMember()) redirect("/member");
  const locale = await getRequestLocale();
  const copy = getMessages(locale).member;

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <div className="mx-auto max-w-md">
        <MemberLoginForm copy={copy} />
        <p className="muted mt-5 text-center text-xs leading-6">{copy.inviteOnly}</p>
      </div>
    </PageFrame>
  );
}
