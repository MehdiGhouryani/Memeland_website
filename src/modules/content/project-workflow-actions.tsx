"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProjectWorkflowActions({
  contentId,
  contentType,
  status,
  authorId,
  actorId,
  role,
}: {
  contentId: string;
  contentType: "project" | "project-update";
  status: string;
  authorId: string;
  actorId: string;
  role: string;
}) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOwner = role === "OWNER";
  const basePath = contentType === "project" ? "/api/admin/projects" : "/api/admin/project-updates";
  const label = contentType === "project" ? "project" : "project update";

  async function run(action: string, body?: unknown) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`${basePath}/${contentId}/${action}`, {
        method: "POST",
        ...(body === undefined ? {} : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? `The ${label} workflow action could not be completed.`));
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
    <div className="panel space-y-4 p-6" aria-busy={pending}>
      <p className="eyebrow">{t("WORKFLOW ACTIONS")}</p>
      {status === "DRAFT" ? (
        <div>
          <p className="muted mb-4 text-sm">{t("Private draft. It is not visible on public pages.")}</p>
          <button type="button" disabled={pending} onClick={() => run("submit")} className="rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
            {pending ? t("SUBMITTING…") : t("SUBMIT FOR REVIEW")}
          </button>
        </div>
      ) : null}
      {status === "IN_REVIEW" ? (
        <div className="space-y-4">
          {isOwner && actorId !== authorId ? (
            <button type="button" disabled={pending} onClick={() => run("approve")} className="rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
              {pending ? t("PROCESSING…") : t("APPROVE")}
            </button>
          ) : (
            <p className="muted text-sm">{t(isOwner ? "A different OWNER must approve the author's work." : "Awaiting independent OWNER review.")}</p>
          )}
          {isOwner ? (
            <div>
              <label htmlFor="project-review-reason" className="eyebrow block">{t("REQUEST CHANGES")}</label>
              <textarea id="project-review-reason" rows={3} minLength={10} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" placeholder={t("Explain the correction needed…")} />
              <button type="button" disabled={pending || reason.trim().length < 10} onClick={() => run("request-changes", { reason })} className="mt-3 rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold disabled:opacity-40">
                {t("RETURN TO AUTHOR")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {status === "APPROVED" && isOwner ? (
        <div>
          <p className="muted mb-4 text-sm">{t("Independent review passed. Publishing makes this")} {t(label)} {t("public.")}</p>
          <button type="button" disabled={pending} onClick={() => run("publish")} className="rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:opacity-50">
            {pending ? t("PUBLISHING…") : t(contentType === "project" ? "PUBLISH PROJECT" : "PUBLISH UPDATE")}
          </button>
        </div>
      ) : null}
      {status === "PUBLISHED" && isOwner ? (
        <div>
          <p className="muted mb-4 text-sm">{t("Archiving removes this")} {t(label)} {t("from public pages.")}</p>
          <button type="button" disabled={pending} onClick={() => { if (window.confirm(t(label === "project" ? "Archive this project?" : "Archive this project update?"))) void run("archive"); }} className="rounded-full border border-[var(--line)] px-6 py-3 text-xs font-semibold disabled:opacity-50">
            {pending ? t("ARCHIVING…") : t(contentType === "project" ? "ARCHIVE PROJECT" : "ARCHIVE UPDATE")}
          </button>
        </div>
      ) : null}
      {status === "ARCHIVED" ? <p className="muted text-sm">{t("Archived and no longer public.")}</p> : null}
      {pending ? <p role="status" aria-live="polite" className="muted text-xs">{t("Applying workflow action…")}</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
