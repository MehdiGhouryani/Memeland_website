"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProjectRevisionRestoreButton({
  projectId,
  revisionNumber,
  canRestore,
}: {
  projectId: string;
  revisionNumber: number;
  canRestore: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restore() {
    if (!canRestore || pending) return;
    if (!window.confirm(`Restore revision ${revisionNumber} as a new draft revision? Earlier revisions will remain unchanged.`)) return;

    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionNumber }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The revision could not be restored.");
        return;
      }
      router.replace(`/admin/projects/${projectId}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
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
      {!canRestore ? <p className="muted text-xs">Restore is available only while this Opportunity is a draft. Published and in-review content must use the editorial workflow.</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
