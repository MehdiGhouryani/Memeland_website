"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { EditorForm, useDraftSlug } from "./editor-form";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { SourceReferenceList } from "./source-reference-list";
import { useRouter } from "next/navigation";
import { richTextDocumentSchema, type RichTextBlock } from "./contracts";
import { RichTextBlockEditor, getRichTextBlocks } from "./rich-text-block-editor";

type Category = {
  id: string;
  label: string;
  slug: string;
  key: string;
};

type SourceReference = {
  id: string;
  title: string;
  publisher: string | null;
};

type InitialArticle = {
  id: string;
  locale: "en" | "fa";
  slug: string;
  categoryId: string;
  title: string;
  excerpt: string;
  body: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceReferenceIds: string[];
};

type ArticleField = "categoryId" | "title" | "slug" | "excerpt" | "body" | "seoTitle" | "seoDescription" | "sourceReferenceIds" | "_form";
type ArticleErrors = Partial<Record<ArticleField, string[]>>;
const articleFields = new Set<string>(["categoryId", "title", "slug", "excerpt", "body", "seoTitle", "seoDescription", "sourceReferenceIds"]);

function articleValidationErrors(value: unknown): ArticleErrors {
  if (!value || typeof value !== "object" || !("issues" in value) || !Array.isArray(value.issues)) return {};
  const errors: ArticleErrors = {};
  for (const issue of value.issues) {
    if (!issue || typeof issue !== "object" || !("message" in issue) || typeof issue.message !== "string") continue;
    const first = "path" in issue && Array.isArray(issue.path) ? issue.path[0] : undefined;
    const field: ArticleField = typeof first === "string" && articleFields.has(first) ? first as ArticleField : "_form";
    (errors[field] ??= []).push(issue.message);
  }
  return errors;
}

function articleErrorId(field: ArticleField) { return `article-error-${field}`; }
function articleValidationProps(field: ArticleField, errors: ArticleErrors) {
  return errors[field]?.length ? { "aria-invalid": true as const, "aria-describedby": articleErrorId(field) } : {};
}
function ArticleFieldError({ field, errors }: { field: ArticleField; errors: ArticleErrors }) {
  const { t } = useAdminTranslator();
  const messages = errors[field];
  return messages?.length ? <p id={articleErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.map(t).join(" ")}</p> : null;
}

export function ArticleEditor({
  categories,
  categoriesByLocale,
  sources,
  sourcesHasMore = false,
  initial,
}: {
  categories: Category[];
  categoriesByLocale?: Record<"en" | "fa", Category[]>;
  sources: SourceReference[];
  sourcesHasMore?: boolean;
  initial?: InitialArticle;
}) {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [locale, setLocale] = useState<"en" | "fa">(initial?.locale ?? (categoriesByLocale?.en.length === 0 ? "fa" : "en"));
  const availableCategories = categoriesByLocale?.[locale] ?? categories;
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? availableCategories[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const { slug, editSlug, suggestSlug } = useDraftSlug(initial?.slug);
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [blocks, setBlocks] = useState<RichTextBlock[]>(() => getRichTextBlocks(initial?.body, "Write the research text here."));
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useUnsavedChanges();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ArticleErrors>({});

  function clearFieldError(field: ArticleField) {
    setError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function changeContentLocale(next: "en" | "fa") {
    if (initial || next === locale) return;
    const nextCategories = categoriesByLocale?.[next] ?? [];
    setLocale(next);
    setCategoryId(nextCategories.find((category) => category.id === categoryId)?.id ?? nextCategories[0]?.id ?? "");
    setError(null);
    setFieldErrors({});
    setDirty(true);
  }

  function updateTitle(value: string) {
    setTitle(value);
    clearFieldError("title");
    if (suggestSlug(value)) clearFieldError("slug");
    setDirty(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !availableCategories.some((category) => category.id === categoryId)) return;
    setError(null);
    setFieldErrors({});
    setPending(true);

    const parsedBody = richTextDocumentSchema.safeParse({
      schemaVersion: 1,
      blocks,
    });
    if (!parsedBody.success) {
      const message = parsedBody.error.issues[0]?.message ?? "Review the article content blocks before saving.";
      setError(t("Review the article content blocks before saving."));
      setFieldErrors({ body: [message] });
      setPending(false);
      return;
    }

    const payload = {
      ...(initial ? {} : { locale }),
      slug,
      categoryId,
      title,
      excerpt,
      body: parsedBody.data,
      seoTitle: seoTitle.trim() || null,
      seoDescription: seoDescription.trim() || null,
      sourceReferenceIds,
    };

    try {
      const response = await fetch(
        initial ? "/api/admin/articles/" + initial.id : "/api/admin/articles",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.id !== "string" || !result.id.trim()) {
        setError(t(result?.message ?? "The article could not be saved."));
        setFieldErrors(articleValidationErrors(result));
        return;
      }

      setDirty(false);
      router.replace("/admin/articles/" + result.id);
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <EditorForm onSubmit={submit} pending={pending} error={error}>
      <section className="space-y-2" aria-labelledby="article-content-language-label">
        <label id="article-content-language-label" htmlFor="article-content-language" className="eyebrow block">{t("CONTENT LANGUAGE")}</label>
        <select id="article-content-language" value={locale} disabled={Boolean(initial)} onChange={(event) => changeContentLocale(event.target.value === "fa" ? "fa" : "en")} className="min-h-11 w-full rounded-lg border border-[var(--line)] form-control px-4 text-sm">
          <option value="en">English</option>
          <option value="fa">فارسی</option>
        </select>
        <p className="muted text-xs leading-6">{t(initial ? "The language of a saved version cannot be changed." : "Choose the language of this article version, independently of the Admin interface. Save it to add the other language as a linked draft.")}</p>
      </section>
      {availableCategories.length === 0 ? <p role="status" className="muted text-xs">{t("No categories exist in this content language. Ask an OWNER to add a category translation.")}</p> : null}
      <div>
        <label htmlFor="article-category" className="eyebrow block">{t("CATEGORY")}</label>
        <select
          id="article-category"
          {...articleValidationProps("categoryId", fieldErrors)}
          required
          value={categoryId}
          onChange={(event) => { setCategoryId(event.target.value); clearFieldError("categoryId"); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        >
          <option value="" disabled>{t("Select a category")}</option>
          {availableCategories.map((category) => (
            <option key={category.id} value={category.id}>{category.label}</option>
          ))}
        </select>
        <ArticleFieldError field="categoryId" errors={fieldErrors} />
      </div>

      <div>
        <label htmlFor="article-title" className="eyebrow block">{t("TITLE")}</label>
        <input
          id="article-title" lang={locale} dir="auto"
          {...articleValidationProps("title", fieldErrors)}
          required
          minLength={8}
          maxLength={180}
          value={title}
          onChange={(event) => updateTitle(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <ArticleFieldError field="title" errors={fieldErrors} />
      </div>

      <div>
        <label htmlFor="article-slug" className="eyebrow block">{t("URL SLUG")}</label>
        <input
          id="article-slug" dir="auto"
          {...articleValidationProps("slug", fieldErrors)}
          required
          maxLength={180}
          value={slug}
          onChange={(event) => { editSlug(event.target.value); clearFieldError("slug"); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <ArticleFieldError field="slug" errors={fieldErrors} />
        <p className="muted mt-2 text-xs" dir="ltr">{locale === "en" ? "/en" : ""}/research/{slug || "article-slug"}</p>
      </div>

      <div>
        <label htmlFor="article-excerpt" className="eyebrow block">{t("SUMMARY")}</label>
        <textarea
          id="article-excerpt" lang={locale} dir="auto"
          {...articleValidationProps("excerpt", fieldErrors)}
          required
          minLength={20}
          maxLength={500}
          rows={3}
          value={excerpt}
          onChange={(event) => { setExcerpt(event.target.value); clearFieldError("excerpt"); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6"
        />
        <ArticleFieldError field="excerpt" errors={fieldErrors} />
      </div>

      <div role="group" aria-label={t("Article content")} aria-describedby={fieldErrors.body?.length ? articleErrorId("body") : undefined}>
        <RichTextBlockEditor
          blocks={blocks}
          onChange={(next) => { setBlocks(next); clearFieldError("body"); setDirty(true); }}
          contentLabel="Article content"
          heading="Build with content blocks"
          description="Add and reorder safe content blocks. Text, links and formatting use the existing Rich Text V1 format."
          previewTitle={title}
          previewSummary={excerpt}
        />
        <ArticleFieldError field="body" errors={fieldErrors} />
      </div>

      <section className="panel space-y-3 p-5" aria-label={t("Search snippet preview")}>
        <p className="eyebrow">{t("SEARCH PREVIEW")}</p>
        <p className="text-sm font-semibold text-[var(--accent)]">{seoTitle.trim() || title || "Article title"}</p>
        <p className="muted text-xs leading-6">{seoDescription.trim() || excerpt || "The article summary will appear here."}</p>
        <div className="flex flex-wrap gap-4 text-[11px] text-[var(--muted)]">
          <span>Title: {seoTitle.length}/70</span>
          <span>Description: {seoDescription.length}/160</span>
        </div>
      </section>

      <div role="group" aria-label={t("Attach sources")} aria-describedby={fieldErrors.sourceReferenceIds?.length ? articleErrorId("sourceReferenceIds") : undefined}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{t("EVIDENCE")}</p>
            <h2 className="mt-2 text-base font-semibold">{t("Attach sources")}</h2>
          </div>
          <Link href="/admin/sources" className="text-xs text-[var(--accent)] hover:underline">{t("MANAGE SOURCE LIBRARY ↗")}</Link>
        </div>
        {sources.length === 0 ? (
          <p className="muted mt-3 text-xs">{t("No references registered yet. You can save the draft without sources and add them later.")}</p>
        ) : (
          <SourceReferenceList
            sources={sources}
            hasMore={sourcesHasMore}
            selectedIds={sourceReferenceIds}
            onChange={(ids) => {
              setSourceReferenceIds(ids);
              clearFieldError("sourceReferenceIds");
              setDirty(true);
            }}
          />
        )}
        <ArticleFieldError field="sourceReferenceIds" errors={fieldErrors} />
      </div>

      <ArticleFieldError field="_form" errors={fieldErrors} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="article-seo-title" className="eyebrow block">{t("SEO TITLE")}</label>
          <input
            id="article-seo-title" lang={locale} dir="auto"
            {...articleValidationProps("seoTitle", fieldErrors)}
            maxLength={70}
            value={seoTitle}
            onChange={(event) => { setSeoTitle(event.target.value); clearFieldError("seoTitle"); setDirty(true); }}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
          />
          <ArticleFieldError field="seoTitle" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="article-seo-description" className="eyebrow block">{t("SEO DESCRIPTION")}</label>
          <textarea
            id="article-seo-description" lang={locale} dir="auto"
            {...articleValidationProps("seoDescription", fieldErrors)}
            rows={2}
            maxLength={160}
            value={seoDescription}
            onChange={(event) => { setSeoDescription(event.target.value); clearFieldError("seoDescription"); setDirty(true); }}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6"
          />
          <ArticleFieldError field="seoDescription" errors={fieldErrors} />
        </div>
      </div>

      {dirty ? <p role="status" className="muted text-xs">{t("Unsaved changes. Your edits are not saved until you choose Save draft.")}</p> : null}
      {error ? <p role="alert" tabIndex={-1} className="text-sm text-[var(--danger)]">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button
          type="submit"
          disabled={pending || !categoryId || !availableCategories.some((category) => category.id === categoryId)}
          className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {pending ? t("SAVING…") : initial ? t("SAVE DRAFT") : t("CREATE DRAFT")}
        </button>
        <span className="muted text-xs">{t("Saving creates an immutable revision. Before following a link away or refreshing/closing this page, you will be asked to confirm.")}</span>
      </div>
    </EditorForm>
  );
}
