import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageFrame } from "@/components/page-frame";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";
import { getCurrentMember } from "@/lib/member-session";
import { MemberSignOutButton } from "@/modules/identity/member-signout-button";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).member;
  return {
    title: { absolute: copy.accountTitle },
    description: copy.accountDescription,
    robots: { index: false, follow: false },
  };
}

export default async function MemberAccountPage() {
  const locale = await getRequestLocale();
  const member = await getCurrentMember();
  if (!member) redirect(localizePathname("/member/login", locale));
  const copy = getMessages(locale).member;

  return (
    <PageFrame compact locale={locale} eyebrow={copy.accountEyebrow} title={copy.accountTitle} description={copy.accountDescription}>
      <section className="member-account panel mx-auto max-w-2xl p-6 md:p-8"
        data-alpha-plus={member.hasAlphaPlus ? "active" : "inactive"}>
        <p className="member-account__label eyebrow">{copy.signedInAs}</p>
        <p className="member-account__display-name mt-2 text-lg font-semibold">{member.displayName}</p>
        <p className="member-account__email muted mt-1 break-all text-sm" dir="ltr">{member.telegramId ? "Telegram · " + member.telegramId : member.email}</p>
        <div className="mt-8 border-t border-[var(--line)] pt-6">
          <p className={"member-account__status " + (member.hasAlphaPlus ? "text-sm font-semibold text-[var(--accent)]" : "text-sm font-semibold")}>
            {member.hasAlphaPlus ? copy.alphaPlusActive : copy.alphaPlusInactive}
          </p>
          {member.hasAlphaPlus ? (
            <p className="member-account__expiry muted mt-2 text-xs">
              {member.alphaPlusExpiresAt
                ? copy.expires + ": " + formatDate(locale, member.alphaPlusExpiresAt, { dateStyle: "long", timeStyle: "short" })
                : copy.noExpiry}
            </p>
          ) : (
            <p className="member-account__contact-owner muted mt-2 text-xs leading-6">{copy.contactOwner}</p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <MemberSignOutButton mini={!!member.telegramId} locale={locale} label={copy.signOut} pendingLabel={copy.signingOut} errorLabel={copy.signOutError} />
          <Link href={localizePathname("/research", locale)} className="text-xs text-[var(--accent)]">{copy.backToResearch} ↗</Link>
        </div>
      </section>
    </PageFrame>
  );
}
