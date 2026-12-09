"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  richTextDocumentSchema,
  type RichTextBlock,
  type RichTextInlineNode,
} from "./contracts";
import { RichTextRenderer } from "./rich-text-renderer";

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

type BlockType = RichTextBlock["type"];
type RichTextMark = "bold" | "italic" | "code" | "strike";

const BLOCK_TYPES: readonly { value: BlockType; label: string }[] = [
  { value: "paragraph", label: "Paragraph" },
  { value: "heading", label: "Heading" },
  { value: "bulletList", label: "Bulleted list" },
  { value: "orderedList", label: "Numbered list" },
  { value: "blockquote", label: "Quote" },
  { value: "codeBlock", label: "Code block" },
  { value: "divider", label: "Divider" },
];

const INLINE_MARKS: readonly { value: RichTextMark; label: string }[] = [
  { value: "bold", label: "Bold" },
  { value: "italic", label: "Italic" },
  { value: "code", label: "Code" },
  { value: "strike", label: "Strike" },
];

function slugCandidate(value: string) {
  return value
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s\p{Z}\u200c_-]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}

function defaultBlocks(): RichTextBlock[] {
  return [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Write the research text here." }],
    },
  ];
}

function getInitialBlocks(value: unknown): RichTextBlock[] {
  const parsed = richTextDocumentSchema.safeParse(value);
  return parsed.success ? [...parsed.data.blocks] : defaultBlocks();
}

function inlineText(content: RichTextInlineNode[]): string {
  return content.map((node) => node.text).join("");
}

function blockText(block: RichTextBlock): string {
  if ("content" in block) return inlineText(block.content);
  if ("items" in block) return block.items.map((item) => inlineText(item.content)).join("\n");
  if (block.type === "codeBlock") return block.text;
  return "";
}

function createBlock(type: BlockType, previousText = ""): RichTextBlock {
  const text = previousText.trim() || (type === "codeBlock" ? "Write code here." : "New content");
  const content: RichTextInlineNode[] = [{ type: "text", text }];

  switch (type) {
    case "paragraph":
      return { type, content };
    case "heading":
      return { type, level: 2, content };
    case "blockquote":
      return { type, content };
    case "bulletList":
    case "orderedList":
      return { type, items: [{ content }] };
    case "codeBlock":
      return { type, language: "text", text };
    case "divider":
      return { type };
  }
}

function InlineContentEditor({
  content,
  onChange,
  label,
}: {
  content: RichTextInlineNode[];
  onChange: (content: RichTextInlineNode[]) => void;
  label: string;
}) {
  function updateNode(index: number, next: RichTextInlineNode) {
    onChange(content.map((node, nodeIndex) => nodeIndex === index ? next : node));
  }

  function removeNode(index: number) {
    if (content.length <= 1) return;
    onChange(content.filter((_, nodeIndex) => nodeIndex !== index));
  }

  function addText() {
    if (content.length >= 60) return;
    onChange([...content, { type: "text", text: "New text" }]);
  }

  function addLink() {
    if (content.length >= 60) return;
    onChange([...content, { type: "link", text: "Link label", href: "/" }]);
  }

  return (
    <div className="space-y-3">
      {content.map((node, index) => (
        <div key={index} className="rounded-xl border border-[var(--line)] bg-black/[.12] p-3">
          {node.type === "text" ? (
            <>
              <label className="block text-xs">
                <span className="muted">{label} · text {index + 1}</span>
                <textarea
                  rows={3}
                  maxLength={10_000}
                  value={node.text}
                  onChange={(event) => updateNode(index, { ...node, text: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 py-3 text-sm leading-6"
                />
              </label>
              <div className="mt-3 flex flex-wrap gap-3">
                {INLINE_MARKS.map((mark) => (
                  <label key={mark.value} className="inline-flex items-center gap-2 text-xs text-[var(--muted)]">
                    <input
                      type="checkbox"
                      checked={(node.marks ?? []).includes(mark.value)}
                      onChange={(event) => {
                        const marks = new Set<RichTextMark>(node.marks ?? []);
                        if (event.target.checked) marks.add(mark.value);
                        else marks.delete(mark.value);
                        const nextMarks = INLINE_MARKS
                          .map((item) => item.value)
                          .filter((item) => marks.has(item));
                        updateNode(index, {
                          ...node,
                          marks: nextMarks.length ? nextMarks : undefined,
                        });
                      }}
                      className="accent-[var(--accent)]"
                    />
                    {mark.label}
                  </label>
                ))}
              </div>
            </>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs">
                <span className="muted">{label} · link text</span>
                <input
                  maxLength={2_000}
                  value={node.text}
                  onChange={(event) => updateNode(index, { ...node, text: event.target.value })}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="muted">Link URL</span>
                <input
                  maxLength={2_048}
                  value={node.href}
                  onChange={(event) => updateNode(index, { ...node, href: event.target.value })}
                  placeholder="https:// or /internal-path"
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-sm"
                />
              </label>
            </div>
          )}
          {content.length > 1 ? (
            <button
              type="button"
              onClick={() => removeNode(index)}
              className="mt-3 text-xs text-red-300 hover:underline"
            >
              Remove segment
            </button>
          ) : null}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={content.length >= 60}
          onClick={addText}
          className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
        >
          + Text
        </button>
        <button
          type="button"
          disabled={content.length >= 60}
          onClick={addLink}
          className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
        >
          + Link
        </button>
      </div>
      <p className="muted text-[11px]">Links must be same-site paths, fragments, or public HTTP(S) URLs without credentials.</p>
    </div>
  );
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
  const [blocks, setBlocks] = useState<RichTextBlock[]>(() => getInitialBlocks(initial?.body));
  const [newBlockType, setNewBlockType] = useState<BlockType>("paragraph");
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (!initial) setSlug(slugCandidate(value));
    setDirty(true);
  }

  function updateBlock(index: number, next: RichTextBlock) {
    setBlocks((current) => current.map((block, blockIndex) => blockIndex === index ? next : block));
    setDirty(true);
  }

  function updateInlineBlock(index: number, content: RichTextInlineNode[]) {
    setBlocks((current) => current.map((block, blockIndex) => {
      if (blockIndex !== index || !("content" in block)) return block;
      return { ...block, content };
    }));
    setDirty(true);
  }

  function updateListItem(index: number, itemIndex: number, content: RichTextInlineNode[]) {
    setBlocks((current) => current.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList")) return block;
      return {
        ...block,
        items: block.items.map((item, currentItemIndex) =>
          currentItemIndex === itemIndex ? { content } : item,
        ),
      };
    }));
    setDirty(true);
  }

  function addListItem(index: number) {
    setBlocks((current) => current.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList")) return block;
      if (block.items.length >= 60) return block;
      return { ...block, items: [...block.items, { content: [{ type: "text", text: "New list item" }] }] };
    }));
    setDirty(true);
  }

  function removeListItem(index: number, itemIndex: number) {
    setBlocks((current) => current.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList") || block.items.length <= 1) return block;
      return { ...block, items: block.items.filter((_, currentItemIndex) => currentItemIndex !== itemIndex) };
    }));
    setDirty(true);
  }

  function addBlock() {
    if (blocks.length >= 120) return;
    setBlocks((current) => [...current, createBlock(newBlockType)]);
    setDirty(true);
  }

  function removeBlock(index: number) {
    setBlocks((current) => {
      const remaining = current.filter((_, blockIndex) => blockIndex !== index);
      return remaining.length ? remaining : defaultBlocks();
    });
    setDirty(true);
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const parsedBody = richTextDocumentSchema.safeParse({
      schemaVersion: 1,
      blocks,
    });
    if (!parsedBody.success) {
      setError(parsedBody.error.issues[0]?.message ?? "Review the article content blocks before saving.");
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
          required
          value={categoryId}
          onChange={(event) => { setCategoryId(event.target.value); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm"
        >
          <option value="" disabled>Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="article-title" className="eyebrow block">TITLE</label>
        <input
          id="article-title"
          required
          minLength={8}
          maxLength={180}
          value={title}
          onChange={(event) => updateTitle(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm"
        />
      </div>

      <div>
        <label htmlFor="article-slug" className="eyebrow block">URL SLUG</label>
        <input
          id="article-slug"
          required
          maxLength={180}
          value={slug}
          onChange={(event) => { setSlug(event.target.value); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm"
        />
        <p className="muted mt-2 text-xs">/research/{slug || "article-slug"}</p>
      </div>

      <div>
        <label htmlFor="article-excerpt" className="eyebrow block">SUMMARY</label>
        <textarea
          id="article-excerpt"
          required
          minLength={20}
          maxLength={500}
          rows={3}
          value={excerpt}
          onChange={(event) => { setExcerpt(event.target.value); setDirty(true); }}
          className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6"
        />
      </div>

      <section className="space-y-4" aria-labelledby="article-content-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">ARTICLE CONTENT</p>
            <h2 id="article-content-heading" className="mt-2 text-base font-semibold">Build with content blocks</h2>
            <p className="muted mt-2 max-w-2xl text-xs leading-6">
              Add and reorder safe content blocks. Text, links and formatting are stored in the existing Rich Text V1 format.
            </p>
          </div>
          <span className="muted text-xs tabular-nums">{blocks.length} / 120 blocks</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] p-3">
          <label className="sr-only" htmlFor="article-add-block-type">Block type</label>
          <select
            id="article-add-block-type"
            value={newBlockType}
            onChange={(event) => setNewBlockType(event.target.value as BlockType)}
            className="min-h-10 rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-xs"
          >
            {BLOCK_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <button
            type="button"
            onClick={addBlock}
            disabled={blocks.length >= 120}
            className="min-h-10 rounded-full bg-[var(--accent)] px-5 text-xs font-bold text-[#0b1713] disabled:opacity-40"
          >
            Add block
          </button>
        </div>

        <div className="space-y-3">
          {blocks.map((block, index) => (
            <section key={index} className="rounded-2xl border border-[var(--line)] p-4 md:p-5" aria-label={"Content block " + (index + 1)}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="muted text-xs tabular-nums">BLOCK {index + 1}</span>
                  <select
                    aria-label={"Block type " + (index + 1)}
                    value={block.type}
                    onChange={(event) => updateBlock(index, createBlock(event.target.value as BlockType, blockText(block)))}
                    className="min-h-9 rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-xs"
                  >
                    {BLOCK_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                  {block.type === "heading" ? (
                    <select
                      aria-label={"Heading level " + (index + 1)}
                      value={block.level}
                      onChange={(event) => updateBlock(index, { ...block, level: Number(event.target.value) as 2 | 3 })}
                      className="min-h-9 rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-xs"
                    >
                      <option value={2}>H2</option>
                      <option value={3}>H3</option>
                    </select>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={index === 0} onClick={() => moveBlock(index, -1)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs disabled:opacity-30" aria-label={"Move block " + (index + 1) + " up"}>↑</button>
                  <button type="button" disabled={index === blocks.length - 1} onClick={() => moveBlock(index, 1)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs disabled:opacity-30" aria-label={"Move block " + (index + 1) + " down"}>↓</button>
                  <button type="button" onClick={() => removeBlock(index)} className="rounded-lg border border-red-400/40 px-3 py-2 text-xs text-red-300">Remove</button>
                </div>
              </div>

              {block.type === "paragraph" || block.type === "heading" || block.type === "blockquote" ? (
                <InlineContentEditor
                  label={"Block " + (index + 1)}
                  content={block.content}
                  onChange={(content) => updateInlineBlock(index, content)}
                />
              ) : null}

              {block.type === "bulletList" || block.type === "orderedList" ? (
                <div className="space-y-4">
                  {block.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="rounded-xl bg-black/[.12] p-3">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="muted text-xs">ITEM {itemIndex + 1}</span>
                        {block.items.length > 1 ? (
                          <button type="button" onClick={() => removeListItem(index, itemIndex)} className="text-xs text-red-300 hover:underline">Remove item</button>
                        ) : null}
                      </div>
                      <InlineContentEditor
                        label={"List item " + (itemIndex + 1)}
                        content={item.content}
                        onChange={(content) => updateListItem(index, itemIndex, content)}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={block.items.length >= 60}
                    onClick={() => addListItem(index)}
                    className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
                  >
                    + Add list item
                  </button>
                </div>
              ) : null}

              {block.type === "codeBlock" ? (
                <div className="space-y-3">
                  <label className="grid gap-2 text-xs sm:max-w-xs">
                    <span className="muted">Code language</span>
                    <select
                      value={block.language ?? "text"}
                      onChange={(event) => updateBlock(index, { ...block, language: event.target.value as "text" | "json" | "javascript" | "typescript" | "bash" | "sql" })}
                      className="min-h-10 rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 text-xs"
                    >
                      {["text", "json", "javascript", "typescript", "bash", "sql"].map((language) => <option key={language} value={language}>{language}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-2 text-xs">
                    <span className="muted">Code</span>
                    <textarea
                      rows={8}
                      maxLength={10_000}
                      value={block.text}
                      onChange={(event) => updateBlock(index, { ...block, text: event.target.value })}
                      spellCheck={false}
                      className="w-full rounded-lg border border-[var(--line-strong)] bg-[#090d12] px-3 py-3 font-mono text-xs leading-6"
                    />
                  </label>
                </div>
              ) : null}

              {block.type === "divider" ? (
                <p className="muted text-xs">A horizontal divider will appear in the article preview.</p>
              ) : null}
            </section>
          ))}
        </div>

        <details className="panel p-4">
          <summary className="cursor-pointer text-sm font-semibold">Preview article content</summary>
          <div className="article-copy mt-5 space-y-6 text-sm leading-8">
            <h2 className="text-xl font-semibold">{title || "Article title"}</h2>
            <p className="muted">{excerpt || "Article summary preview"}</p>
            <RichTextRenderer document={{ schemaVersion: 1, blocks }} />
          </div>
        </details>
      </section>

      <section className="panel space-y-3 p-5" aria-label="Search snippet preview">
        <p className="eyebrow">SEARCH PREVIEW</p>
        <p className="text-sm font-semibold text-[var(--accent)]">{seoTitle.trim() || title || "Article title"}</p>
        <p className="muted text-xs leading-6">{seoDescription.trim() || excerpt || "The article summary will appear here."}</p>
        <div className="flex flex-wrap gap-4 text-[11px] text-[var(--muted)]">
          <span>Title: {seoTitle.length}/70</span>
          <span>Description: {seoDescription.length}/160</span>
        </div>
      </section>

      <div>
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
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="article-seo-title" className="eyebrow block">SEO TITLE</label>
          <input
            id="article-seo-title"
            maxLength={70}
            value={seoTitle}
            onChange={(event) => { setSeoTitle(event.target.value); setDirty(true); }}
            className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="article-seo-description" className="eyebrow block">SEO DESCRIPTION</label>
          <textarea
            id="article-seo-description"
            rows={2}
            maxLength={160}
            value={seoDescription}
            onChange={(event) => { setSeoDescription(event.target.value); setDirty(true); }}
            className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6"
          />
        </div>
      </div>

      {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your edits are not saved until you choose Save draft.</p> : null}
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button
          type="submit"
          disabled={pending || !categoryId}
          className="rounded-full bg-[var(--accent)] px-7 py-3 text-xs font-bold tracking-wider text-[#0b1713] disabled:opacity-50"
        >
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE DRAFT"}
        </button>
        <span className="muted text-xs">Saving creates an immutable revision. Unsaved changes are protected when leaving this page.</span>
      </div>
    </form>
  );
}
