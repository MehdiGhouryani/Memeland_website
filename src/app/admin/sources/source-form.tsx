"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  SourceFieldError,
  sourceValidationErrors,
  sourceValidationProps,
  type SourceField,
} from "@/modules/content/source-form-validation";

export function SourceReferenceForm() {
  const router = useRouter();
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof sourceValidationErrors>>({});

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  function clearFieldError(field: SourceField) {
    setError(null);
    setSuccess(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<T>(field: SourceField, setter: (value: T) => void, value: T) {
    setter(value);
    clearFieldError(field);
    setDirty(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});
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
        setFieldErrors(sourceValidationErrors(result));
        return;
      }
      setCanonicalUrl("");
      setTitle("");
      setPublisher("");
      setPublishedAt("");
      setDirty(false);
      setSuccess("Source added to the evidence library.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="panel grid gap-4 p-6 md:grid-cols-2">
      <div className="md:col-span-2">
        <label htmlFor="source-url" className="eyebrow block">CANONICAL URL</label>
        <input id="source-url" type="url" required maxLength={2048} disabled={pending} value={canonicalUrl} {...sourceValidationProps("canonicalUrl", fieldErrors)} onChange={(event) => updateField("canonicalUrl", setCanonicalUrl, event.target.value)} placeholder="https://…" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <SourceFieldError field="canonicalUrl" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-title" className="eyebrow block">SOURCE TITLE</label>
        <input id="source-title" required minLength={2} maxLength={180} disabled={pending} value={title} {...sourceValidationProps("title", fieldErrors)} onChange={(event) => updateField("title", setTitle, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <SourceFieldError field="title" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-publisher" className="eyebrow block">PUBLISHER</label>
        <input id="source-publisher" maxLength={120} disabled={pending} value={publisher} {...sourceValidationProps("publisher", fieldErrors)} onChange={(event) => updateField("publisher", setPublisher, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <SourceFieldError field="publisher" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-date" className="eyebrow block">PUBLICATION DATE</label>
        <input id="source-date" type="date" disabled={pending} value={publishedAt} {...sourceValidationProps("publishedAt", fieldErrors)} onChange={(event) => updateField("publishedAt", setPublishedAt, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <SourceFieldError field="publishedAt" errors={fieldErrors} />
      </div>
      <div className="md:col-span-2 space-y-2">
        <SourceFieldError field="_form" errors={fieldErrors} />
        {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your source is not saved until you choose Add source.</p> : null}
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        {success ? <p role="status" className="text-sm text-[var(--success)]">{success}</p> : null}
      </div>
      <div className="md:col-span-2">
        <button type="submit" disabled={pending} className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">{pending ? "SAVING…" : "ADD SOURCE"}</button>
      </div>
    </form>
  );
}
