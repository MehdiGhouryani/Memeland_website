"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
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

function slugCandidate(value: string) {
  return value
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s\p{Z}\u200c_-]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}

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
  const messages = errors[field];
  return messages?.length ? <p id={articleErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.join(" ")}</p> : null;
}

export function ArticleEditor({
  categories,
  sources,
  initial,
}: {
  categories: Category[];
  sources: SourceReference[];
  initial?: InitialArticle;
}) {
  const router = useRouter();
  const locale = initial?.locale ?? "en";
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [blocks, setBlocks] = useState<RichTextBlock[]>(() => getRichTextBlocks(initial?.body, "Write the research text here."));
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ArticleErrors>({});

  function clearFieldError(field: ArticleField) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  function updateTitle(value: string) {
    setTitle(value);
    clearFieldError("title");
    if (!initial) { setSlug(slugCandidate(value)); clearFieldError("slug"); }
    setDirty(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setPending(true);

    const parsedBody = richTextDocumentSchema.safeParse({
      schemaVersion: 1,
      blocks,
    });
    if (!parsedBody.success) {
      const message = parsedBody.error.issues[0]?.message ?? "Review the article content blocks before saving.";
      setError("Review the article content blocks before saving.");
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
      if (!response.ok) {
        setError(result?.message ?? "The article could not be saved.");
        setFieldErrors(articleValidationErrors(result));
        return;
      }

      setDirty(false);
      router.replace("/admin/articles/" + result.id);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel space-y-6 p-6 md:p-8">
      <div>
        <label htmlFor="article-category" className="eyebrow block">CATEGORY</label>
        <select
          id="article-category"
          {...articleValidationProps("categoryId", fieldErrors)}
          required
          value={categoryId}
          onChange={(event) => { setCategoryId(event.target.value); clearFieldError("categoryId"); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        >
          <option value="" disabled>Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.label}</option>
          ))}
        </select>
        <ArticleFieldError field="categoryId" errors={fieldErrors} />
      </div>

      <div>
        <label htmlFor="article-title" className="eyebrow block">TITLE</label>
        <input
          id="article-title"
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
        <label htmlFor="article-slug" className="eyebrow block">URL SLUG</label>
        <input
          id="article-slug"
          {...articleValidationProps("slug", fieldErrors)}
          required
          maxLength={180}
          value={slug}
          onChange={(event) => { setSlug(event.target.value); clearFieldError("slug"); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
        />
        <ArticleFieldError field="slug" errors={fieldErrors} />
        <p className="muted mt-2 text-xs">/research/{slug || "article-slug"}</p>
      </div>

      <div>
        <label htmlFor="article-excerpt" className="eyebrow block">SUMMARY</label>
        <textarea
          id="article-excerpt"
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

      <div role="group" aria-label="Article content" aria-describedby={fieldErrors.body?.length ? articleErrorId("body") : undefined}>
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

      <section className="panel space-y-3 p-5" aria-label="Search snippet preview">
        <p className="eyebrow">SEARCH PREVIEW</p>
        <p className="text-sm font-semibold text-[var(--accent)]">{seoTitle.trim() || title || "Article title"}</p>
        <p className="muted text-xs leading-6">{seoDescription.trim() || excerpt || "The article summary will appear here."}</p>
        <div className="flex flex-wrap gap-4 text-[11px] text-[var(--muted)]">
          <span>Title: {seoTitle.length}/70</span>
          <span>Description: {seoDescription.length}/160</span>
        </div>
      </section>

      <div role="group" aria-label="Attach sources" aria-describedby={fieldErrors.sourceReferenceIds?.length ? articleErrorId("sourceReferenceIds") : undefined}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">EVIDENCE</p>
            <h2 className="mt-2 text-base font-semibold">Attach sources</h2>
          </div>
          <Link href="/admin/sources" className="text-xs text-[var(--accent)] hover:underline">MANAGE SOURCE LIBRARY ↗</Link>
        </div>
        {sources.length === 0 ? (
          <p className="muted mt-3 text-xs">No references registered yet. You can save the draft without sources and add them later.</p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {sources.map((source) => (
              <label key={source.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3 text-sm">
                <input
                  type="checkbox"
                  checked={sourceReferenceIds.includes(source.id)}
                  onChange={(event) => {
                    setSourceReferenceIds((current) =>
                      event.target.checked
                        ? [...current, source.id]
                        : current.filter((id) => id !== source.id),
                    );
                    clearFieldError("sourceReferenceIds");
                    setDirty(true);
                  }}
                  className="mt-1 accent-[var(--accent)]"
                />
                <span className="min-w-0">
                  <span className="block font-medium">{source.title}</span>
                  {source.publisher ? <span className="muted mt-1 block text-xs">{source.publisher}</span> : null}
                </span>
              </label>
            ))}
          </div>
        )}
        <ArticleFieldError field="sourceReferenceIds" errors={fieldErrors} />
      </div>

      <ArticleFieldError field="_form" errors={fieldErrors} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="article-seo-title" className="eyebrow block">SEO TITLE</label>
          <input
            id="article-seo-title"
            {...articleValidationProps("seoTitle", fieldErrors)}
            maxLength={70}
            value={seoTitle}
            onChange={(event) => { setSeoTitle(event.target.value); clearFieldError("seoTitle"); setDirty(true); }}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
          />
          <ArticleFieldError field="seoTitle" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="article-seo-description" className="eyebrow block">SEO DESCRIPTION</label>
          <textarea
            id="article-seo-description"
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

      {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your edits are not saved until you choose Save draft.</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button
          type="submit"
          disabled={pending || !categoryId}
          className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50"
        >
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE DRAFT"}
        </button>
        <span className="muted text-xs">Saving creates an immutable revision. Unsaved changes are protected when leaving this page.</span>
      </div>
    </form>
  );
}
