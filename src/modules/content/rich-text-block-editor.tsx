"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { RichTextBlock, RichTextInlineNode, richTextDocumentSchema } from "./contracts";
import { RichTextRenderer } from "./rich-text-renderer";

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

function inlineText(content: RichTextInlineNode[]): string {
  return content.map((node) => node.text).join("");
}

function blockText(block: RichTextBlock): string {
  if ("content" in block) return inlineText(block.content);
  if ("items" in block) return block.items.map((item) => inlineText(item.content)).join("\n");
  if (block.type === "codeBlock") return block.text;
  return "";
}

export function createDefaultRichTextBlocks(text = "Write the content here."): RichTextBlock[] {
  return [{
    type: "paragraph",
    content: [{ type: "text", text }],
  }];
}

export function getRichTextBlocks(value: unknown, fallbackText = "Write the content here."): RichTextBlock[] {
  const parsed = richTextDocumentSchema.safeParse(value);
  return parsed.success ? [...parsed.data.blocks] : createDefaultRichTextBlocks(fallbackText);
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
  const { t } = useAdminTranslator();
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
                <span className="muted">{label} · {t("text")} {index + 1}</span>
                <textarea
                  rows={3}
                  maxLength={10_000}
                  value={node.text}
                  onChange={(event) => updateNode(index, { ...node, text: event.target.value })}
                  className="mt-2 w-full rounded-lg border border-[var(--line-strong)] form-control px-3 py-3 text-sm leading-6"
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
                    {t(mark.label)}
                  </label>
                ))}
              </div>
            </>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs">
                <span className="muted">{label} · {t("link text")}</span>
                <input
                  maxLength={2_000}
                  value={node.text}
                  onChange={(event) => updateNode(index, { ...node, text: event.target.value })}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line-strong)] form-control px-3 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="muted">{t("Link URL")}</span>
                <input
                  maxLength={2_048}
                  dir="ltr" value={node.href}
                  onChange={(event) => updateNode(index, { ...node, href: event.target.value })}
                  placeholder={t("https:// or /internal-path")}
                  className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line-strong)] form-control px-3 text-sm"
                />
              </label>
            </div>
          )}
          {content.length > 1 ? (
            <button type="button" onClick={() => removeNode(index)} className="mt-3 text-xs text-[var(--danger)] hover:underline">
              {t("Remove segment")}
            </button>
          ) : null}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={content.length >= 60} onClick={addText} className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40">
          {t("+ Text")}
        </button>
        <button type="button" disabled={content.length >= 60} onClick={addLink} className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40">
          {t("+ Link")}
        </button>
      </div>
      <p className="muted text-[11px]">{t("Links must be same-site paths, fragments, or public HTTP(S) URLs without credentials.")}</p>
    </div>
  );
}

export function RichTextBlockEditor({
  blocks,
  onChange,
  contentLabel,
  heading,
  description,
  previewTitle,
  previewSummary,
}: {
  blocks: RichTextBlock[];
  onChange: (blocks: RichTextBlock[]) => void;
  contentLabel: string;
  heading: string;
  description: string;
  previewTitle?: string;
  previewSummary?: string;
}) {
  const { t } = useAdminTranslator();
  function updateBlock(index: number, next: RichTextBlock) {
    onChange(blocks.map((block, blockIndex) => blockIndex === index ? next : block));
  }

  function updateInlineBlock(index: number, content: RichTextInlineNode[]) {
    onChange(blocks.map((block, blockIndex) => {
      if (blockIndex !== index || !("content" in block)) return block;
      return { ...block, content };
    }));
  }

  function updateListItem(index: number, itemIndex: number, content: RichTextInlineNode[]) {
    onChange(blocks.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList")) return block;
      return {
        ...block,
        items: block.items.map((item, currentItemIndex) =>
          currentItemIndex === itemIndex ? { content } : item,
        ),
      };
    }));
  }

  function addListItem(index: number) {
    onChange(blocks.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList")) return block;
      if (block.items.length >= 60) return block;
      return { ...block, items: [...block.items, { content: [{ type: "text", text: "New list item" }] }] };
    }));
  }

  function removeListItem(index: number, itemIndex: number) {
    onChange(blocks.map((block, blockIndex) => {
      if (blockIndex !== index || (block.type !== "bulletList" && block.type !== "orderedList") || block.items.length <= 1) return block;
      return { ...block, items: block.items.filter((_, currentItemIndex) => currentItemIndex !== itemIndex) };
    }));
  }

  function addBlock(type: BlockType) {
    if (blocks.length >= 120) return;
    onChange([...blocks, createBlock(type)]);
  }

  function removeBlock(index: number) {
    const remaining = blocks.filter((_, blockIndex) => blockIndex !== index);
    onChange(remaining.length ? remaining : createDefaultRichTextBlocks());
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <section className="space-y-4" aria-labelledby="rich-text-content-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t(contentLabel).toUpperCase()}</p>
          <h2 id="rich-text-content-heading" className="mt-2 text-base font-semibold">{t(heading)}</h2>
          <p className="muted mt-2 max-w-2xl text-xs leading-6">{t(description)}</p>
        </div>
        <span className="muted text-xs tabular-nums">{blocks.length} / 120 {t("blocks")}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] p-3">
        <div className="flex flex-wrap gap-2">
          {BLOCK_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              disabled={blocks.length >= 120}
              onClick={() => addBlock(type.value)}
              className="min-h-10 rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
            >
              + {t(type.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {blocks.map((block, index) => (
          <section key={index} className="rounded-2xl border border-[var(--line)] p-4 md:p-5" aria-label={t("Content block ") + (index + 1)}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="muted text-xs tabular-nums">{t("BLOCK")} {index + 1}</span>
                <select
                  aria-label={t("Block type ") + (index + 1)}
                  value={block.type}
                  onChange={(event) => updateBlock(index, createBlock(event.target.value as BlockType, blockText(block)))}
                  className="min-h-9 rounded-lg border border-[var(--line-strong)] form-control px-3 text-xs"
                >
                  {BLOCK_TYPES.map((type) => <option key={type.value} value={type.value}>{t(type.label)}</option>)}
                </select>
                {block.type === "heading" ? (
                  <select
                    aria-label={t("Heading level ") + (index + 1)}
                    value={block.level}
                    onChange={(event) => updateBlock(index, { ...block, level: Number(event.target.value) as 2 | 3 })}
                    className="min-h-9 rounded-lg border border-[var(--line-strong)] form-control px-3 text-xs"
                  >
                    <option value={2}>{t("H2")}</option>
                    <option value={3}>{t("H3")}</option>
                  </select>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" disabled={index === 0} onClick={() => moveBlock(index, -1)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs disabled:opacity-30" aria-label={t("Move block {count} up").replace("{count}", String(index + 1))}>↑</button>
                <button type="button" disabled={index === blocks.length - 1} onClick={() => moveBlock(index, 1)} className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs disabled:opacity-30" aria-label={t("Move block {count} down").replace("{count}", String(index + 1))}>↓</button>
                <button type="button" onClick={() => removeBlock(index)} className="rounded-lg border border-red-400/40 px-3 py-2 text-xs text-[var(--danger)]">{t("Remove")}</button>
              </div>
            </div>

            {block.type === "paragraph" || block.type === "heading" || block.type === "blockquote" ? (
              <InlineContentEditor
                label={t("Block ") + (index + 1)}
                content={block.content}
                onChange={(content) => updateInlineBlock(index, content)}
              />
            ) : null}

            {block.type === "bulletList" || block.type === "orderedList" ? (
              <div className="space-y-4">
                {block.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="rounded-xl bg-black/[.12] p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="muted text-xs">{t("ITEM")} {itemIndex + 1}</span>
                      {block.items.length > 1 ? (
                        <button type="button" onClick={() => removeListItem(index, itemIndex)} className="text-xs text-[var(--danger)] hover:underline">{t("Remove item")}</button>
                      ) : null}
                    </div>
                    <InlineContentEditor
                      label={t("List item ") + (itemIndex + 1)}
                      content={item.content}
                      onChange={(content) => updateListItem(index, itemIndex, content)}
                    />
                  </div>
                ))}
                <button type="button" disabled={block.items.length >= 60} onClick={() => addListItem(index)} className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-xs font-semibold disabled:opacity-40">
                  {t("+ Add list item")}
                </button>
              </div>
            ) : null}

            {block.type === "codeBlock" ? (
              <div className="space-y-3">
                <label className="grid gap-2 text-xs sm:max-w-xs">
                  <span className="muted">{t("Code language")}</span>
                  <select
                    value={block.language ?? "text"}
                    onChange={(event) => updateBlock(index, { ...block, language: event.target.value as "text" | "json" | "javascript" | "typescript" | "bash" | "sql" })}
                    className="min-h-10 rounded-lg border border-[var(--line-strong)] form-control px-3 text-xs"
                  >
                    {["text", "json", "javascript", "typescript", "bash", "sql"].map((language) => <option key={language} value={language}>{language}</option>)}
                  </select>
                </label>
                <label className="grid gap-2 text-xs">
                  <span className="muted">{t("Code")}</span>
                  <textarea rows={8} maxLength={10_000} dir="ltr" value={block.text} onChange={(event) => updateBlock(index, { ...block, text: event.target.value })} spellCheck={false} className="w-full rounded-lg border border-[var(--line-strong)] form-control px-3 py-3 font-mono text-xs leading-6" />
                </label>
              </div>
            ) : null}

            {block.type === "divider" ? <p className="muted text-xs">{t("A horizontal divider will appear in the preview.")}</p> : null}
          </section>
        ))}
      </div>

      <details className="panel p-4">
        <summary className="min-h-6 cursor-pointer text-sm font-semibold">{t("Preview")} {t(contentLabel).toLowerCase()}</summary>
        <div className="article-copy mt-5 space-y-6 text-sm leading-8">
          {previewTitle ? <h2 className="text-xl font-semibold">{previewTitle}</h2> : null}
          {previewSummary ? <p className="muted">{previewSummary}</p> : null}
          <RichTextRenderer document={{ schemaVersion: 1, blocks }} />
        </div>
      </details>
    </section>
  );
}
