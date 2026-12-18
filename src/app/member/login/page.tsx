import { memberEmailReady } from "@/lib/member-email";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageFrame } from "@/components/page-frame";
import { getRequestLocale } from "@/lib/i18n/request";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname } from "@/lib/i18n/locales";
import { getCurrentMember } from "@/lib/member-session";
import { MemberLoginForm } from "@/modules/identity/member-login-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).member;
  return {
    title: { absolute: copy.title },
    description: copy.description,
    robots: { index: false, follow: false },
  };
}

export default async function MemberLoginPage() {
  const locale = await getRequestLocale();
  if (await getCurrentMember()) redirect(localizePathname("/member", locale));
  const copy = getMessages(locale).member;

  return (
    <PageFrame compact locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <div className="mx-auto max-w-md">
        {memberEmailReady ? <MemberLoginForm copy={copy} /> : <p role="status">{copy.telegramLogin}</p>}
        <p className="muted mt-5 text-center text-xs leading-6">{copy.inviteOnly}</p>
      </div>
    </PageFrame>
  );
}
