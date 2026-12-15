"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const locales = [
  { value: "en", label: "English" },
  { value: "fa", label: "فارسی" },
] as const;

type ContentType = "article" | "project";

export function CreateContentTranslationButton({
  contentType,
  translationId,
  sourceLocale,
  existingLocales,
}: {
  contentType: ContentType;
  translationId: string;
  sourceLocale: string;
  existingLocales: string[];
}) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const options = useMemo(
    () => locales.filter((locale) => locale.value !== sourceLocale && !existingLocales.includes(locale.value)),
    [sourceLocale, existingLocales],
  );
  const [targetLocale, setTargetLocale] = useState<string>(options[0]?.value ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createTranslation() {
    if (!targetLocale || pending) return;
    setPending(true);
    setError(null);
    try {
      const resource = contentType === "article" ? "articles" : "projects";
      const response = await fetch(`/api/admin/${resource}/${translationId}/translations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: targetLocale }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "The translation draft could not be created."));
        return;
      }
      router.push(`/admin/${resource}/${result.id}`);
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      {options.length > 0 ? (
        <>
          <div>
            <label htmlFor={`translation-locale-${translationId}`} className="eyebrow block">{t("CREATE LANGUAGE DRAFT")}</label>
            <select
              id={`translation-locale-${translationId}`}
              value={targetLocale}
              onChange={(event) => setTargetLocale(event.target.value)}
              disabled={pending}
              className="mt-2 rounded-lg border border-[var(--line)] form-control px-4 py-3 text-xs"
            >
              {options.map((locale) => <option key={locale.value} value={locale.value}>{t(locale.label)}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={() => void createTranslation()}
            disabled={!targetLocale || pending}
            className="rounded-full action-primary px-5 py-3 text-[10px] font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50"
          >
            {t(pending ? "CREATING…" : "CREATE DRAFT")}
          </button>
        </>
      ) : (
        <p className="muted text-xs">{t("Every supported language already has a translation record.")}</p>
      )}
      {error ? <p role="alert" className="w-full text-xs text-[var(--danger)]">{error}</p> : null}
    </div>
  );
}
