"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState, type FormEvent } from "react";
import { useUnsavedChanges } from "@/modules/content/use-unsaved-changes";
import { useRouter } from "next/navigation";
import {
  SourceFieldError,
  sourceValidationErrors,
  sourceValidationProps,
  type SourceField,
} from "@/modules/content/source-form-validation";

type SourceMetadata = {
  id: string;
  canonicalUrl: string;
  title: string;
  publisher: string | null;
  publishedAt: string | null;
};

export function SourceReferenceMetadataForm({ source }: { source: SourceMetadata }) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [canonicalUrl, setCanonicalUrl] = useState(source.canonicalUrl);
  const [title, setTitle] = useState(source.title);
  const [publisher, setPublisher] = useState(source.publisher ?? "");
  const [publishedAt, setPublishedAt] = useState(source.publishedAt?.slice(0, 10) ?? "");
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useUnsavedChanges();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof sourceValidationErrors>>({});

  function clearFieldError(field: SourceField) {
    setError(null);
    setSuccess(null);
    setFieldErrors((current) => {
      if (!current[field] && !current._form) return current;
      const next = { ...current };
      delete next[field];
      delete next._form;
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
    if (!window.confirm("Save these shared Source metadata corrections? The before and after values will be recorded in the Audit Log.")) return;

    setPending(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});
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
        setError(t(result?.message ?? "The Source metadata could not be updated."));
        setFieldErrors(sourceValidationErrors(result));
        return;
      }
      setDirty(false);
      setSuccess(t("Saved. The metadata change has been recorded in the Audit Log."));
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="panel mb-7 grid gap-4 p-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <p className="eyebrow">{t("OWNER-ONLY · AUDITED CORRECTION")}</p>
        <h2 className="mt-2 text-lg font-semibold">{t("Correct shared Source metadata")}</h2>
        <p className="muted mt-2 text-xs leading-6">
          {t("Changes apply everywhere this Source is referenced. Before and after values are stored in the Audit Log. The retrieval timestamp is system-managed and cannot be edited here.")}
        </p>
      </div>
      <div className="md:col-span-2">
        <label htmlFor="source-edit-url" className="eyebrow block">{t("CANONICAL URL")}</label>
        <input
          id="source-edit-url" dir="ltr"
          type="url"
          required
          maxLength={2048}
          disabled={pending}
          value={canonicalUrl}
          {...sourceValidationProps("canonicalUrl", fieldErrors)}
          onChange={(event) => updateField("canonicalUrl", setCanonicalUrl, event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <SourceFieldError field="canonicalUrl" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-edit-title" className="eyebrow block">{t("SOURCE TITLE")}</label>
        <input
          id="source-edit-title"
          required
          minLength={2}
          maxLength={180}
          disabled={pending}
          value={title}
          {...sourceValidationProps("title", fieldErrors)}
          onChange={(event) => updateField("title", setTitle, event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <SourceFieldError field="title" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-edit-publisher" className="eyebrow block">{t("PUBLISHER")}</label>
        <input
          id="source-edit-publisher"
          maxLength={120}
          disabled={pending}
          value={publisher}
          {...sourceValidationProps("publisher", fieldErrors)}
          onChange={(event) => updateField("publisher", setPublisher, event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <SourceFieldError field="publisher" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="source-edit-date" className="eyebrow block">{t("PUBLICATION DATE")}</label>
        <input
          id="source-edit-date"
          type="date"
          disabled={pending}
          value={publishedAt}
          {...sourceValidationProps("publishedAt", fieldErrors)}
          onChange={(event) => updateField("publishedAt", setPublishedAt, event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <SourceFieldError field="publishedAt" errors={fieldErrors} />
      </div>
      <div className="flex flex-col items-start justify-end gap-3">
        <SourceFieldError field="_form" errors={fieldErrors} />
        {dirty ? <p role="status" className="muted text-xs">{t("Unsaved changes. Your corrections are not saved until you confirm Save source metadata.")}</p> : null}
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
