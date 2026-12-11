"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function SourceReferenceForm() {
  const router = useRouter();
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/sources", {
        method: "POST",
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
        setError(result?.message ?? "The source could not be saved.");
        return;
      }
      setCanonicalUrl("");
      setTitle("");
      setPublisher("");
      setPublishedAt("");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel grid gap-4 p-6 md:grid-cols-2">
      <div className="md:col-span-2">
        <label htmlFor="source-url" className="eyebrow block">CANONICAL URL</label>
        <input id="source-url" type="url" required maxLength={2048} value={canonicalUrl} onChange={(event) => setCanonicalUrl(event.target.value)} placeholder="https://…" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="source-title" className="eyebrow block">SOURCE TITLE</label>
        <input id="source-title" required minLength={2} maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="source-publisher" className="eyebrow block">PUBLISHER</label>
        <input id="source-publisher" maxLength={120} value={publisher} onChange={(event) => setPublisher(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="source-date" className="eyebrow block">PUBLICATION DATE</label>
        <input id="source-date" type="date" value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      {error ? <p role="alert" className="text-sm text-[var(--danger)] md:col-span-2">{error}</p> : null}
      <div className="md:col-span-2">
        <button type="submit" disabled={pending} className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">{pending ? "SAVING…" : "ADD SOURCE"}</button>
      </div>
    </form>
  );
}
