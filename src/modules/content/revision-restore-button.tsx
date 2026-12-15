"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState } from "react";
import { useRouter } from "next/navigation";

const unavailable = {
  "articles": "Restore is available only while this article is a draft. Published and in-review content must use the editorial workflow.",
  "projects": "Restore is available only while this Project is a draft. Published and in-review content must use the editorial workflow.",
  "project-updates": "Restore is available only while this Update is a draft and its parent Project remains accessible.",
} as const;

export function RevisionRestoreButton({
  resource,
  translationId,
  revisionNumber,
  canRestore,
}: {
  resource: keyof typeof unavailable;
  translationId: string;
  revisionNumber: number;
  canRestore: boolean;
}) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const path = `/admin/${resource}/${encodeURIComponent(translationId)}`;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restore() {
    if (!canRestore || pending) return;
    if (!window.confirm(t("Restore revision") + " " + revisionNumber + t(" as a new draft revision? Earlier revisions will remain unchanged."))) return;

    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api${path}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionNumber }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The revision could not be restored."));
        return;
      }
      router.replace(path);
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={!canRestore || pending}
        onClick={() => void restore()}
        className="rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? "RESTORING…" : `RESTORE REVISION ${revisionNumber}`}
      </button>
      {!canRestore ? <p className="muted text-xs">{t(unavailable[resource])}</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
