"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type LocaleOption = { value: string; label: string };

export function ArticleCategoryTranslationForm({
  categoryId,
  availableLocales,
}: {
  categoryId: string;
  availableLocales: LocaleOption[];
}) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [locale, setLocale] = useState<string>(availableLocales[0]?.value ?? "");
  const [label, setLabel] = useState("");
  const [slug, setSlug] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateLabel(value: string) {
    setLabel(value);
    if (!slug) setSlug(value.normalize("NFC").trim().toLowerCase().replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, ""));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!locale || pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/articles/categories/${categoryId}/translations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, label, slug }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "Category translation could not be created."));
        return;
      }
      setLabel("");
      setSlug("");
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  if (availableLocales.length === 0) return null;
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl border border-[var(--line)] p-4 md:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
      <div>
        <label htmlFor={`category-locale-${categoryId}`} className="eyebrow block">{t("LANGUAGE")}</label>
        <select id={`category-locale-${categoryId}`} value={locale} onChange={(event) => setLocale(event.target.value)} disabled={pending} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-3 py-3 text-xs">
          {availableLocales.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`category-label-${categoryId}`} className="eyebrow block">{t("TRANSLATED NAME")}</label>
        <input id={`category-label-${categoryId}`} required minLength={2} maxLength={80} value={label} onChange={(event) => updateLabel(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-3 py-3 text-xs" />
      </div>
      <div>
        <label htmlFor={`category-slug-${categoryId}`} className="eyebrow block">{t("LOCALE URL SLUG")}</label>
        <input id={`category-slug-${categoryId}`} required maxLength={180} value={slug} onChange={(event) => setSlug(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-3 py-3 text-xs" />
      </div>
      <button type="submit" disabled={pending || !locale} className="rounded-full action-primary px-5 py-3 text-[10px] font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
        {pending ? "SAVING…" : "ADD LANGUAGE"}
      </button>
      {error ? <p role="alert" className="text-xs text-[var(--danger)] md:col-span-4">{error}</p> : null}
    </form>
  );
}
