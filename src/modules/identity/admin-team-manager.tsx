"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { formatUtcDateTime } from "@/lib/i18n/format";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_ROLES } from "@/modules/identity/permissions";

type AdminTeamRow = {
  telegramStaffId: string | null;
  managed: boolean;
  id: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  banned: boolean;
  banReason: string | null;
  banExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  activeSessionCount: number;
};

type Props = {
  admins: AdminTeamRow[];
  currentAdminId: string;
  totalCount: number;
  pagination: ReactNode;
};

const roleOptions = [
  { value: "OWNER", label: "OWNER" },
  { value: "EDITOR", label: "EDITOR" },
  { value: "ANALYST", label: "ANALYST" },
] as const;

export function AdminTeamManager({ admins, currentAdminId, totalCount, pagination }: Props) {
  const { locale, t } = useAdminTranslator();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<(typeof ADMIN_ROLES)[number]>("ANALYST");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function createAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The administrator account could not be created."));
        return;
      }
      setNotice(t("Administrator account created for {email}. Share the temporary password securely outside the website.").replace("{email}", () => result.email));
      setDisplayName("");
      setEmail("");
      setPassword("");
      setRole("ANALYST");
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  async function changeRole(admin: AdminTeamRow, nextRole: string) {
    if (nextRole === admin.role) return;
    if (!window.confirm(t("Change role for") + " " + admin.email + " " + t("from") + " " + t(admin.role) + " " + t("to") + " " + t(nextRole) + "? " + t("Their existing sessions will be revoked."))) {
      return;
    }
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team/" + admin.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "role", role: nextRole }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The administrator role could not be changed."));
      } else {
        setNotice(t("Administrator role updated. Their previous sessions were revoked."));
      }
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  async function deactivate(admin: AdminTeamRow) {
    const reason = window.prompt(t("Enter the reason for deactivating") + " " + admin.email + ". " + t("This reason is recorded in the audit log."));
    if (reason === null) return;
    if (reason.trim().length < 3) {
      setError(t("Enter a reason with at least three characters."));
      return;
    }
    if (!window.confirm(t("Deactivate") + " " + admin.email + " " + t("and revoke all of their sessions?"))) return;

    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team/" + admin.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deactivate", reason: reason.trim() }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The administrator account could not be deactivated."));
      } else {
        setNotice(t("Administrator deactivated and all sessions revoked."));
      }
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  async function changeTelegram(admin: AdminTeamRow, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const previous = admin.telegramStaffId;
    const id = previous ? null : String(new FormData(event.currentTarget).get("telegramId")).trim();
    const action = previous ? t("Disconnect Telegram") : t("Link Telegram");
    if (!window.confirm(action + " · " + (id ?? previous) + " · " + admin.email + "? " + t("Their existing sessions will be revoked."))) return;
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team/" + admin.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "telegram", id, previous }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) setError(t(result?.message ?? "Access denied."));
      else setNotice(t("Telegram access updated. Reopen the Mini App."));
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  async function reactivate(admin: AdminTeamRow) {
    if (!window.confirm(t("Reactivate") + " " + admin.email + "? " + t("The administrator will be able to sign in again."))) return;
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team/" + admin.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reactivate" }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The administrator account could not be reactivated."));
      } else {
        setNotice(t("Administrator reactivated. A new sign-in is required."));
      }
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={createAdmin} className="panel grid gap-4 p-6 md:grid-cols-2 md:p-8">
        <div className="md:col-span-2">
          <p className="eyebrow">{t("OWNER-ONLY · INVITATION BY ADMIN")}</p>
          <h2 className="mt-2 text-xl font-semibold">{t("Add an administrator")}</h2>
          <p className="muted mt-2 text-sm leading-6">
            {t("New team accounts cannot self-register. Set a temporary password and share it through a separate trusted channel.")}
          </p>
        </div>
        <label className="grid gap-2 text-xs">
          <span className="eyebrow">{t("DISPLAY NAME")}</span>
          <input readOnly={pending} required minLength={1} maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="name" className="min-h-11 rounded-xl border border-[var(--line)] form-control px-4 text-sm" />
        </label>
        <label className="grid gap-2 text-xs">
          <span className="eyebrow">{t("EMAIL")}</span>
          <input readOnly={pending} required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)}
            autoComplete="email" className="min-h-11 rounded-xl border border-[var(--line)] form-control px-4 text-sm" />
        </label>
        <label className="grid gap-2 text-xs">
          <span className="eyebrow">{t("TEMPORARY PASSWORD")}</span>
          <input readOnly={pending} required type="password" minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password" className="min-h-11 rounded-xl border border-[var(--line)] form-control px-4 text-sm" />
        </label>
        <label className="grid gap-2 text-xs">
          <span className="eyebrow">{t("ROLE")}</span>
          <select disabled={pending} value={role} onChange={(event) => setRole(event.target.value as (typeof ADMIN_ROLES)[number])}
            className="min-h-11 rounded-xl border border-[var(--line)] form-control px-4 text-sm">
            {roleOptions.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button type="submit" disabled={pending} className="rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
            {t("CREATE ADMIN ACCOUNT")}
          </button>
          <span className="muted text-xs">{t("Minimum password length: 12 characters.")}</span>
        </div>
      </form>

      {error ? <p role="alert" className="rounded-xl border border-red-500/40 p-4 text-sm text-[var(--danger)]">{error}</p> : null}
      {notice ? <p role="status" aria-live="polite" className="rounded-xl border border-[var(--line)] p-4 text-sm">{notice}</p> : null}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t("ADMINISTRATOR ACCESS")}</p>
          <h2 className="mt-2 text-xl font-semibold">{t("Team directory")}</h2>
        </div>
        <span className="muted text-xs">{t("{count} administrators").replace("{count}", totalCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US"))}</span>
      </div>

      {admins.length === 0 ? (
        <div className="panel p-8">
          <p className="eyebrow">{t("NO MATCHING ADMINISTRATORS")}</p>
          <p className="muted mt-3 text-sm">{t("Change the filters or create an administrator account.")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {admins.map((admin) => {
            const isSelf = admin.id === currentAdminId;
            return (
              <article key={admin.id} className="panel grid gap-4 p-5 lg:grid-cols-[minmax(0,1.2fr)_180px_minmax(0,1fr)] lg:items-center">
                <div className="min-w-0">
                  <p className="font-semibold">{admin.displayName}</p>
                  {admin.telegramStaffId && <p className="text-sm"><bdi>Telegram · {admin.telegramStaffId}</bdi></p>}
                  {!isSelf && !admin.managed && (admin.isActive || admin.telegramStaffId) &&
                    <form className="mt-2 flex flex-wrap gap-2" onSubmit={event => changeTelegram(admin, event)}>
                      {!admin.telegramStaffId && <input name="telegramId" required dir="ltr" inputMode="numeric"
                        pattern="[1-9][0-9]{0,15}" maxLength={16} disabled={pending}
                        placeholder={t("Numeric Telegram ID")} aria-label={t("Numeric Telegram ID") + " · " + admin.email}
                        className="form-control min-h-11 w-44 max-w-full rounded-xl px-3 text-sm" />}
                      <button type="submit" disabled={pending} className="min-h-11 rounded-full border border-[var(--line)] px-4 text-xs font-semibold">
                        {admin.telegramStaffId ? t("Disconnect Telegram") : t("Link Telegram")}
                      </button>
                    </form>}
                  <p className="muted mt-1 break-all text-xs">{admin.email}</p>
                  <p className="muted mt-2 text-xs">{t("Added")} <time dateTime={admin.createdAt}>{formatUtcDateTime(admin.createdAt, locale)}</time></p>
                </div>
                <div>
                  <p className="eyebrow">{t("ACCOUNT")}</p>
                  <p className="mt-1 text-sm">{t(admin.isActive ? "Active" : "Deactivated")}</p>
                  <p className="muted mt-1 text-xs">{t("{count} active sessions").replace("{count}", admin.activeSessionCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US"))}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={"admin-role-" + admin.id}>{t("Role for {email}").replace("{email}", () => admin.email)}</label>
                  <select id={"admin-role-" + admin.id} disabled={pending || isSelf} value={admin.role}
                    onChange={(event) => void changeRole(admin, event.target.value)}
                    className="min-h-10 rounded-lg border border-[var(--line)] form-control px-3 text-xs">
                    {roleOptions.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
                  </select>
                  <Link href={"/admin/team/" + admin.id + "/sessions"} className="rounded-full border border-[var(--line)] px-4 py-2.5 text-xs font-semibold">
                    {t("SESSIONS")}
                  </Link>
                  {!isSelf && admin.isActive ? (
                    <button type="button" disabled={pending} onClick={() => void deactivate(admin)}
                      className="rounded-full border border-red-500/40 px-4 py-2.5 text-xs font-semibold text-[var(--danger)] disabled:opacity-50">
                      {t("DEACTIVATE")}
                    </button>
                  ) : !isSelf ? (
                    <button type="button" disabled={pending} onClick={() => void reactivate(admin)}
                      className="rounded-full border border-[var(--line-strong)] px-4 py-2.5 text-xs font-semibold disabled:opacity-50">
                      {t("REACTIVATE")}
                    </button>
                  ) : <span className="muted text-xs">{t("Current account")}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pagination}
    </div>
  );
}
