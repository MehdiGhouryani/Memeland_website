import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();
const contentDirectory = join(root, "src", "modules", "content");
const contractsPath = join(contentDirectory, "contracts.ts");
const rendererPath = join(contentDirectory, "rich-text-renderer.tsx");
const localeImport = 'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";';

async function loadContracts(tempFile) {
  const source = await readFile(contractsPath, "utf8");
  const executableSource = source.replace(
    localeImport,
    'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "en" as const;',
  );
  const transpiled = ts.transpileModule(executableSource, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  await writeFile(tempFile, transpiled, { flag: "wx" });
  return import(pathToFileURL(tempFile).href);
}

function validDocument() {
  return {
    schemaVersion: 1,
    blocks: [
      {
        type: "heading",
        level: 2,
        content: [{ type: "text", text: "Market context", marks: ["bold"] }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Evidence first. " },
          { type: "text", text: "Review carefully", marks: ["italic", "bold"] },
          { type: "link", text: "Primary source", href: "https://research.example.org/report" },
          { type: "link", text: "Research index", href: "/research" },
          { type: "text", text: "<script>alert(1)</script>" },
        ],
      },
      {
        type: "bulletList",
        items: [{ content: [{ type: "text", text: "Downside case" }] }],
      },
      {
        type: "orderedList",
        items: [{ content: [{ type: "text", text: "Verify assumptions" }] }],
      },
      {
        type: "blockquote",
        content: [{ type: "text", text: "Uncertainty must remain visible." }],
      },
      { type: "codeBlock", language: "json", text: '{"verified":true}' },
      { type: "divider" },
    ],
  };
}

test("versioned rich-text schema accepts the supported document format and safe link forms", async () => {
  const tempFile = join(dirname(fileURLToPath(import.meta.url)), `.rich-text-contracts-${randomUUID()}.mjs`);
  try {
    const contracts = await loadContracts(tempFile);
    const parsed = contracts.richTextDocumentSchema.parse(validDocument());
    assert.equal(parsed.schemaVersion, 1);
    assert.equal(parsed.blocks.length, 7);

    for (const href of ["/", "/research/methodology", "#risk", "http://example.org", "https://example.org/report"]) {
      const document = {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "link", text: "Open", href }] }],
      };
      assert.equal(contracts.richTextDocumentSchema.safeParse(document).success, true);
    }
  } finally {
    await unlink(tempFile).catch(() => undefined);
  }
});

test("versioned rich-text schema rejects executable URLs, raw HTML nodes, unknown fields and unbounded payloads", async () => {
  const tempFile = join(dirname(fileURLToPath(import.meta.url)), `.rich-text-contracts-${randomUUID()}.mjs`);
  try {
    const contracts = await loadContracts(tempFile);
    const invalidDocuments = [
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "link", text: "Run", href: "javascript:alert(1)" }] }],
      },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "link", text: "External", href: "//evil.example/path" }] }],
      },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "link", text: "Backslash", href: "/\\\\evil.example/path" }] }],
      },
      { schemaVersion: 2, blocks: [{ type: "paragraph", content: [{ type: "text", text: "Future format" }] }] },
      { schemaVersion: 1, blocks: [{ type: "html", html: "<script>alert(1)</script>" }] },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "text", text: "Unexpected", onClick: "alert(1)" }] }],
      },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "text", text: "Duplicate marks", marks: ["bold", "bold"] }] }],
      },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "link", text: "Credential URL", href: "https://user:pass@example.org" }] }],
      },
      {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: Array.from({ length: 40 }, () => ({ type: "text", text: "x".repeat(10_000) })) }],
      },
    ];

    for (const document of invalidDocuments) {
      assert.equal(
        contracts.richTextDocumentSchema.safeParse(document).success,
        false,
        `Expected document to be rejected: ${JSON.stringify(document).slice(0, 100)}`,
      );
    }
  } finally {
    await unlink(tempFile).catch(() => undefined);
  }
});

test("rich-text renderer escapes text, renders only allowlisted structures and fails closed on invalid documents", async () => {
  const id = randomUUID();
  const testDirectory = dirname(fileURLToPath(import.meta.url));
  const contractsTemp = join(testDirectory, `.rich-text-contracts-${id}.mjs`);
  const rendererTemp = join(testDirectory, `.rich-text-renderer-${id}.mjs`);

  try {
    const contracts = await loadContracts(contractsTemp);
    const rendererSource = await readFile(rendererPath, "utf8");
    const importBlock = `import {
  richTextDocumentSchema,
  type RichTextBlock,
  type RichTextInlineNode,
} from "./contracts";`;
    const rendererExecutable = rendererSource.replace(
      importBlock,
      `import { richTextDocumentSchema } from "./${basename(contractsTemp)}";`,
    );
    const transpiledRenderer = ts.transpileModule(rendererExecutable, {
      compilerOptions: {
        module: ts.ModuleKind.ES2022,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    }).outputText;
    await writeFile(rendererTemp, transpiledRenderer, { flag: "wx" });

    const renderer = await import(pathToFileURL(rendererTemp).href);
    const markup = renderToStaticMarkup(
      createElement(renderer.RichTextRenderer, {
        document: validDocument(),
        className: "article-copy",
      }),
    );

    assert.ok(markup.includes("<h2><strong>Market context</strong></h2>"));
    assert.ok(markup.includes("<strong><em>Review carefully</em></strong>"));
    assert.ok(markup.includes('href="https://research.example.org/report"'));
    assert.ok(markup.includes('target="_blank"'));
    assert.ok(markup.includes('rel="noopener noreferrer"'));
    assert.ok(markup.includes('href="/research"'));
    assert.ok(markup.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.equal(markup.includes("<script>"), false);
    assert.equal(markup.includes("<img"), false);
    assert.equal(markup.includes("onerror="), false);

    const invalidMarkup = renderToStaticMarkup(
      createElement(renderer.RichTextRenderer, {
        document: {
          schemaVersion: 1,
          blocks: [{ type: "paragraph", content: [{ type: "link", text: "Bad", href: "javascript:alert(1)" }] }],
        },
      }),
    );
    assert.equal(invalidMarkup, "");
    assert.ok((await readFile(rendererPath, "utf8")).includes("richTextDocumentSchema.safeParse"));
    assert.equal((await readFile(rendererPath, "utf8")).includes("dangerouslySetInnerHTML"), false);
    assert.equal(contracts.richTextDocumentSchema.safeParse(validDocument()).success, true);
  } finally {
    await unlink(rendererTemp).catch(() => undefined);
    await unlink(contractsTemp).catch(() => undefined);
  }
});
