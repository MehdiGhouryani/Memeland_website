"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CallWorkflowActions({
  callId,
  status,
  isOwner,
  canEdit,
}: {
  callId: string;
  status: string;
  isOwner: boolean;
  canEdit: boolean;
}) {
  const { locale, t } = useAdminTranslator();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function run(path: string, body?: unknown) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/calls/${callId}/${path}`, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The call workflow action failed.");
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="panel space-y-4 p-5" aria-busy={pending}>
      <p className="eyebrow">{t("CALL WORKFLOW")}</p>
      {status === "DRAFT" && canEdit ? (
        <button type="button" disabled={pending} onClick={() => run("submit")} className="w-full rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
          {t("SUBMIT FOR OWNER REVIEW")}
        </button>
      ) : null}
      {status === "IN_REVIEW" && isOwner ? (
        <>
          <button type="button" disabled={pending} onClick={() => run("approve")} className="w-full rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
            {t("APPROVE CALL")}
          </button>
          <div className="space-y-2 border-t border-[var(--line)] pt-4">
            <label htmlFor="call-request-changes" className="eyebrow block">{t("REQUEST CHANGES · REQUIRED REASON")}</label>
            <textarea id="call-request-changes" rows={3} minLength={10} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-lg border border-[var(--line)] form-control px-3 py-2 text-xs leading-5" />
            <button type="button" disabled={pending || reason.trim().length < 10} onClick={() => run("request-changes", { reason })} className="w-full rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50">
              {t("REQUEST CHANGES")}
            </button>
          </div>
        </>
      ) : null}
      {status === "APPROVED" && isOwner ? (
        <button type="button" disabled={pending} onClick={() => run("publish")} className="w-full rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
          {t("ISSUE / PUBLISH CALL")}
        </button>
      ) : null}
      {status === "PUBLISHED" && isOwner ? (
        <button type="button" disabled={pending} onClick={() => run("archive")} className="w-full rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50">
          {t("ARCHIVE CALL")}
        </button>
      ) : null}
      <p className="muted text-xs leading-5">
        {t("Issued setup terms are immutable. Later market commentary and changes must be appended to the live event timeline.")}
      </p>
      {pending ? <p role="status" aria-live="polite" className="muted text-xs">{t("Applying workflow action…")}</p> : null}
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
