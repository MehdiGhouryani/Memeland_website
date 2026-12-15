"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ArticleCategoryForm() {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [slug, setSlug] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateLabel(value: string) {
    setLabel(value);
    if (!slug) {
      setSlug(value.normalize("NFC").trim().toLowerCase().replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, ""));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/articles/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, label, slug, locale: "en" }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(t(result?.message ?? "Category could not be created."));
        return;
      }
      setKey("");
      setLabel("");
      setSlug("");
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel grid gap-4 p-6 md:grid-cols-2">
      <div>
        <label htmlFor="category-key" className="eyebrow block">{t("STABLE KEY")}</label>
        <input id="category-key" required minLength={2} maxLength={60} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={key} onChange={(event) => setKey(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" placeholder={t("market-research")} />
      </div>
      <div>
        <label htmlFor="category-label" className="eyebrow block">{t("DISPLAY NAME")}</label>
        <input id="category-label" required minLength={2} maxLength={80} value={label} onChange={(event) => updateLabel(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="category-slug" className="eyebrow block">{t("URL SLUG")}</label>
        <input id="category-slug" required maxLength={180} value={slug} onChange={(event) => setSlug(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      {error ? <p role="alert" className="text-sm text-[var(--danger)] md:col-span-2">{error}</p> : null}
      <div className="md:col-span-2">
        <button type="submit" disabled={pending} className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? "CREATING…" : "CREATE CATEGORY"}
        </button>
      </div>
    </form>
  );
}
