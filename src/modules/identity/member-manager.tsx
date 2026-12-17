"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { formatUtcDateTime } from "@/lib/i18n/format";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export type MemberRow = {
  id: string;
  email: string | null;
  telegramId: string | null;
  displayName: string;
  isActive: boolean;
  createdAt: string;
  alphaPlusStatus: "NONE" | "ACTIVE" | "EXPIRED" | "REVOKED";
  alphaPlusExpiresAt: string | null;
};

function identityInput(value: string) {
  const clean = value.trim();
  return /^[0-9]+$/.test(clean) ? { telegramId: clean } : { email: clean.toLowerCase() };
}

const statusLabel: Record<MemberRow["alphaPlusStatus"], string> = {
  NONE: "No VIP access",
  ACTIVE: "VIP active",
  EXPIRED: "VIP expired",
  REVOKED: "VIP revoked",
};

type MemberManagerProps = {
  members: MemberRow[];
  totalCount: number;
  directoryFilters: ReactNode;
  directoryPagination: ReactNode;
};

export function MemberManager({
  members,
  totalCount,
  directoryFilters,
  directoryPagination,
}: MemberManagerProps) {
  const { locale, t } = useAdminTranslator();
  const router = useRouter();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [email, setEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [action, setAction] = useState<"invite" | "grant" | "revoke" | null>(null);
  const pending = action !== null;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [revokeNotice, setRevokeNotice] = useState<string | null>(null);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setAction("invite");
    setInviteError(null);
    setInviteNotice(null);

    try {
      const response = await fetch("/api/admin/members/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...identityInput(inviteEmail),
          displayName: inviteName.trim(),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setInviteError(t(result?.message ?? "The member invitation could not be created."));
        return;
      }
      setInviteEmail("");
      setInviteName("");
      setInviteNotice(t(identityInput(inviteEmail).telegramId ? "Telegram member created without Alpha Plus." : "Member account created without VIP access. The invited address can now request an email code."));
      router.refresh();
    } catch {
      setInviteError(t("Network error. Please try again."));
    } finally {
      setAction(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setAction("grant");
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...identityInput(email),
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The VIP access could not be granted."));
        return;
      }
      setEmail("");
      setExpiresAt("");
      setNotice(t("Alpha Plus access has been granted to the invited member."));
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setAction(null);
    }
  }

  async function revoke(memberId: string) {
    if (pending) return;
    setAction("revoke");
    setRevokeError(null);
    setRevokeNotice(null);
    try {
      const response = await fetch("/api/admin/members/" + memberId + "/revoke", { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setRevokeError(t(result?.message ?? "The VIP grant could not be revoked."));
        return;
      }
      setRevokeNotice(t("Alpha Plus access has been revoked."));
      router.refresh();
    } catch {
      setRevokeError(t("Network error. Please try again."));
    } finally {
      setAction(null);
    }
  }

  return (
    <div className="space-y-10">
      <form onSubmit={invite} aria-busy={action === "invite"} onChange={() => { setInviteError(null); setInviteNotice(null); }} className="panel grid gap-4 p-6 md:grid-cols-2 md:p-8">
        <div className="md:col-span-2">
          <p className="eyebrow">{t("INVITATION-ONLY MEMBER")}</p>
          <h2 className="mt-2 text-xl font-semibold">{t("Create a member account")}</h2>
          <p className="muted mt-2 text-sm leading-6">
            {t("Use a numeric Telegram ID or an email address. Creating an account does not grant VIP access.")}
          </p>
        </div>
        <label className="block">
          <span className="eyebrow">{t("DISPLAY NAME")}</span>
          <input required maxLength={80} readOnly={action === "invite"} value={inviteName} onChange={(event) => setInviteName(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        </label>
        <label className="block">
          <span className="eyebrow">{t("EMAIL")} {t("OR TELEGRAM ID")}</span>
          <input required type="text" dir="ltr" maxLength={254} autoComplete="off" readOnly={action === "invite"} value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        </label>
        <div className="md:col-span-2">
          <button type="submit" disabled={pending}
            className="rounded-full border border-[var(--accent)] px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent)] disabled:opacity-60">
            {t(action === "invite" ? "SAVING…" : "CREATE INVITED MEMBER")}
          </button>
        </div>
        {inviteError ? <p role="alert" className="text-sm text-[var(--danger)] md:col-span-2">{inviteError}</p> : null}
        {inviteNotice ? <p role="status" className="text-sm text-[var(--accent)] md:col-span-2">{inviteNotice}</p> : null}
      </form>

      <form onSubmit={submit} aria-busy={action === "grant"} onChange={() => { setError(null); setNotice(null); }} className="panel grid gap-4 p-6 md:grid-cols-2 md:p-8">
        <div className="md:col-span-2">
          <p className="eyebrow">{t("ALPHA PLUS ENTITLEMENT")}</p>
          <h2 className="mt-2 text-xl font-semibold">{t("Grant VIP access")}</h2>
          <p className="muted mt-2 text-sm leading-6">
            {t("Only an invited member account can receive VIP by email. Telegram members appear after their first launch or can be created above. Leave expiry blank for ongoing access.")}
          </p>
        </div>
        <label className="block md:col-span-2">
          <span className="eyebrow">{t("INVITED MEMBER EMAIL")} {t("OR TELEGRAM ID")}</span>
          <input required type="text" dir="ltr" maxLength={254} autoComplete="off" readOnly={action === "grant"} value={email} onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        </label>
        <label className="block md:col-span-2">
          <span className="eyebrow">{t("VIP EXPIRY (OPTIONAL)")}</span>
          <input type="datetime-local" readOnly={action === "grant"} value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm sm:max-w-sm" />
        </label>
        {error ? <p role="alert" className="text-sm text-[var(--danger)] md:col-span-2">{error}</p> : null}
        {notice ? <p role="status" className="text-sm text-[var(--accent)] md:col-span-2">{notice}</p> : null}
        <div className="md:col-span-2">
          <button type="submit" disabled={pending}
            className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-60">
            {t(action === "grant" ? "SAVING…" : "GRANT VIP TO INVITED MEMBER")}
          </button>
        </div>
      </form>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t("MEMBER DIRECTORY")}</p>
            <h2 className="mt-2 text-xl font-semibold">{t("Member accounts")}</h2>
          </div>
          <span className="muted text-xs">{t("{total} total · {count} on this page").replace("{total}", totalCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")).replace("{count}", members.length.toLocaleString(locale === "fa" ? "fa-IR" : "en-US"))}</span>
        </div>
        {directoryFilters}
        {revokeError ? <p role="alert" className="mb-4 text-sm text-[var(--danger)]">{revokeError}</p> : null}
        {revokeNotice ? <p role="status" aria-live="polite" className="mb-4 text-sm text-[var(--accent)]">{revokeNotice}</p> : null}
        {members.length === 0 ? (
          <div className="panel p-8">
            <p className="eyebrow">{t(totalCount > 0 ? "NO MEMBERS ON THIS PAGE" : "NO MEMBERS YET")}</p>
            <p className="muted mt-3 text-sm">
              {t(totalCount > 0
                ? "This page is outside the current result range. Return to the first page."
                : "No member accounts have been created or match the current filters.")}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member) => (
              <article key={member.id} className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{member.displayName}</p>
                  <p className="muted mt-1 break-all text-xs">{member.telegramId ? <bdi>Telegram · {member.telegramId}</bdi> : member.email}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px]">
                    <span className={member.alphaPlusStatus === "ACTIVE" ? "text-[var(--accent)]" : "muted"}>
                      {t(statusLabel[member.alphaPlusStatus])}
                    </span>
                    {member.alphaPlusExpiresAt ? (
                      <time className="muted" dateTime={member.alphaPlusExpiresAt}>
                        {t("Expires")} {formatUtcDateTime(member.alphaPlusExpiresAt, locale)}
                      </time>
                    ) : member.alphaPlusStatus === "ACTIVE" ? (
                      <span className="muted">{t("No expiry")}</span>
                    ) : null}
                    {!member.isActive ? <span className="text-[var(--danger)]">{t("Account disabled")}</span> : null}
                  </div>
                </div>
                {member.alphaPlusStatus === "ACTIVE" ? (
                  <details className="member-revoke-confirmation">
                    <summary
                      className="member-revoke-confirmation__trigger w-fit cursor-pointer rounded-full border border-red-400/40 px-4 py-2 text-xs text-[var(--danger)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {t("REVOKE VIP")}
                    </summary>
                    <div className="member-revoke-confirmation__panel mt-3 max-w-sm rounded-xl border border-red-400/30 bg-[var(--surface-raised)] p-4"
                      role="group"
                      aria-labelledby={`member-revoke-confirm-title-${member.id}`}
                    >
                      <p id={`member-revoke-confirm-title-${member.id}`} className="text-sm font-semibold">
                        {t("Revoke Alpha Plus for {name}?").replace("{name}", () => member.displayName)}
                      </p>
                      <p className="muted mt-2 text-xs leading-6">
                        {t("This removes Alpha Plus access immediately and records the change in the audit log.")}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" disabled={pending} onClick={() => void revoke(member.id)}
                          className="min-h-10 rounded-full bg-red-500/15 px-4 text-xs font-bold text-[var(--danger)] disabled:opacity-60">
                          {t("CONFIRM REVOKE")}
                        </button>
                        <button type="button" disabled={pending}
                          onClick={(event) => {
                            const details = event.currentTarget.closest("details");
                            if (details) details.open = false;
                          }}
                          className="min-h-10 rounded-full border border-[var(--line-strong)] px-4 text-xs font-semibold disabled:opacity-60">
                          {t("KEEP ACCESS")}
                        </button>
                      </div>
                    </div>
                  </details>
                ) : null}
              </article>
            ))}
          </div>
        )}
        {directoryPagination}
      </section>
    </div>
  );
}
