"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { formatUtcDateTime } from "@/lib/i18n/format";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type AdminSessionRow = {
  id: string;
  createdAt: string;
  lastSeenAt: string | null;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
};

type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  sessions: AdminSessionRow[];
};

export function AdminTeamSessionsManager({
  admin,
  currentAdminId,
}: {
  admin: AdminUser;
  currentAdminId: string;
}) {
  const { locale, t } = useAdminTranslator();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isSelf = admin.id === currentAdminId;

  async function revoke(action: "revoke" | "revoke-all", sessionId?: string) {
    if (isSelf) {
      setError(t("You cannot revoke sessions from your own administrator account here."));
      return;
    }
    const message = action === "revoke-all"
      ? t("Revoke all active sessions for") + " " + admin.email + "?"
      : t("Revoke this session for") + " " + admin.email + "?";
    if (!window.confirm(message)) return;
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/team/" + admin.id + "/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "revoke-all" ? { action } : { action, sessionId }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The session could not be revoked."));
      } else {
        setNotice(t(action === "revoke-all" ? "All active sessions were revoked." : "The selected session was revoked."));
      }
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{t("ACTIVE ADMIN SESSIONS")}</p>
          <h2 className="mt-2 text-xl font-semibold">{t("{count} active sessions").replace("{count}", admin.sessions.length.toLocaleString(locale === "fa" ? "fa-IR" : "en-US"))}</h2>
        </div>
        <button type="button" disabled={pending || isSelf || admin.sessions.length === 0}
          onClick={() => void revoke("revoke-all")}
          className="rounded-full border border-red-500/40 px-5 py-3 text-xs font-semibold text-[var(--danger)] disabled:opacity-40">
          {t("REVOKE ALL SESSIONS")}
        </button>
      </div>
      {isSelf ? <p className="muted text-xs">{t("Session revocation for your own account is disabled here to prevent accidental lockout.")}</p> : null}
      {error ? <p role="alert" className="rounded-xl border border-red-500/40 p-4 text-sm text-[var(--danger)]">{error}</p> : null}
      {notice ? <p role="status" aria-live="polite" className="rounded-xl border border-[var(--line)] p-4 text-sm">{notice}</p> : null}

      {admin.sessions.length === 0 ? (
        <div className="panel p-8">
          <p className="eyebrow">{t("NO ACTIVE SESSIONS")}</p>
          <p className="muted mt-3 text-sm">{t("This administrator has no unexpired active sessions.")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {admin.sessions.map((session) => (
            <article key={session.id} className="panel grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="font-medium">{t("Session created")} {formatUtcDateTime(session.createdAt, locale)}</p>
                <p className="muted mt-1 text-xs">{t("Last seen:")} {session.lastSeenAt ? formatUtcDateTime(session.lastSeenAt, locale) : t("Not recorded")}</p>
                <p className="muted mt-1 break-all text-xs">{t("IP:")} {session.ipAddress ?? t("Not recorded")}</p>
                <p className="muted mt-1 break-words text-xs">{t("Browser:")} {session.userAgent ?? t("Not recorded")}</p>
                <p className="muted mt-1 text-xs">{t("Expires:")} {formatUtcDateTime(session.expiresAt, locale)}</p>
              </div>
              <button type="button" disabled={pending || isSelf}
                onClick={() => void revoke("revoke", session.id)}
                className="rounded-full border border-red-500/40 px-5 py-3 text-xs font-semibold text-[var(--danger)] disabled:opacity-40">
                {t("REVOKE SESSION")}
              </button>
            </article>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/team" className="text-xs font-semibold text-[var(--accent)]">{t("← BACK TO ADMIN TEAM")}</Link>
        <span className="muted text-xs">{t("Session tokens are never displayed in this workspace.")}</span>
      </div>
    </div>
  );
}
