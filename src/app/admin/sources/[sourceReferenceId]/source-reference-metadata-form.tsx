"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type SourceMetadata = {
  id: string;
  canonicalUrl: string;
  title: string;
  publisher: string | null;
  publishedAt: string | null;
};

export function SourceReferenceMetadataForm({ source }: { source: SourceMetadata }) {
  const router = useRouter();
  const [canonicalUrl, setCanonicalUrl] = useState(source.canonicalUrl);
  const [title, setTitle] = useState(source.title);
  const [publisher, setPublisher] = useState(source.publisher ?? "");
  const [publishedAt, setPublishedAt] = useState(source.publishedAt?.slice(0, 10) ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!window.confirm("Save these shared Source metadata corrections? The before and after values will be recorded in the Audit Log.")) return;

    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/admin/sources/${source.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          canonicalUrl,
          title,
          publisher: publisher.trim() || null,
          publishedAt: publishedAt ? new Date(`${publishedAt}T00:00:00.000Z`).toISOString() : null,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The Source metadata could not be updated.");
        return;
      }
      setSuccess("Saved. The metadata change has been recorded in the Audit Log.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel mb-7 grid gap-4 p-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <p className="eyebrow">OWNER-ONLY · AUDITED CORRECTION</p>
        <h2 className="mt-2 text-lg font-semibold">Correct shared Source metadata</h2>
        <p className="muted mt-2 text-xs leading-6">
          Changes apply everywhere this Source is referenced. Before and after values are stored in the Audit Log. The retrieval timestamp is system-managed and cannot be edited here.
        </p>
      </div>
      <div className="md:col-span-2">
        <label htmlFor="source-edit-url" className="eyebrow block">CANONICAL URL</label>
        <input
          id="source-edit-url"
          type="url"
          required
          maxLength={2048}
          value={canonicalUrl}
          onChange={(event) => setCanonicalUrl(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="source-edit-title" className="eyebrow block">SOURCE TITLE</label>
        <input
          id="source-edit-title"
          required
          minLength={2}
          maxLength={180}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="source-edit-publisher" className="eyebrow block">PUBLISHER</label>
        <input
          id="source-edit-publisher"
          maxLength={120}
          value={publisher}
          onChange={(event) => setPublisher(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="source-edit-date" className="eyebrow block">PUBLICATION DATE</label>
        <input
          id="source-edit-date"
          type="date"
          value={publishedAt}
          onChange={(event) => setPublishedAt(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
      </div>
      <div className="flex flex-col items-start justify-end gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {pending ? "SAVING…" : "SAVE SOURCE METADATA"}
        </button>
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        {success ? <p role="status" className="text-sm text-[var(--success)]">{success}</p> : null}
      </div>
    </form>
  );
}
