import { z } from "zod";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";

export const contentLocaleSchema = z.enum(SUPPORTED_LOCALES);

export const adminContentSearchSchema = z.string().trim().min(2).max(100).optional();

const unicodeSlugPattern =
  /^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:-[\p{L}\p{M}\p{N}]+)*$/u;

export const contentSlugSchema = z
  .string()
  .transform((value) => value.normalize("NFC"))
  .pipe(
    z
      .string()
      .min(1)
      .max(180)
      .regex(
        unicodeSlugPattern,
        "Use letters or numbers separated by single hyphens.",
      )
      .refine(
        (value) => value === value.toLowerCase(),
        "Slugs must be lowercase.",
      ),
  );

export const publicSourceUrlSchema = z
  .string()
  .max(2048)
  .url()
  .refine((value) => {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  }, "Source URLs must be public HTTP(S) URLs without embedded credentials.");

export const publicContentListQuerySchema = z
  .object({
    locale: contentLocaleSchema.default(DEFAULT_LOCALE),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(30).default(12),
  })
  .strict();

export const publicContentSlugQuerySchema = z
  .object({
    locale: contentLocaleSchema.default(DEFAULT_LOCALE),
    slug: contentSlugSchema,
  })
  .strict();

export type ContentLocale = z.infer<typeof contentLocaleSchema>;
export type PublicContentListQuery = z.infer<
  typeof publicContentListQuerySchema
>;

export function createSlugCandidate(title: string): string {
  return title
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[\s\p{Z}\u200c_-]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}


const richTextMarkSchema = z.enum(["bold", "italic", "code", "strike"]);

const richTextHrefSchema = z
  .string()
  .min(1)
  .max(2048)
  .refine((value) => value === value.trim(), "Links cannot contain leading or trailing whitespace.")
  .refine((value) => {
    const containsControlCharacter = Array.from(value).some((character) => {
      const codePoint = character.charCodeAt(0);
      return codePoint < 32 || codePoint === 127;
    });

    if (containsControlCharacter || value.includes(String.fromCharCode(92))) {
      return false;
    }

    if (value.startsWith("/")) {
      return !value.startsWith("//");
    }

    if (value.startsWith("#")) {
      return value.length > 1;
    }

    try {
      const url = new URL(value);
      return (
        (url.protocol === "https:" || url.protocol === "http:") &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, "Links must be same-origin paths, non-empty fragments, or public HTTP(S) URLs without credentials.");

const richTextTextNodeSchema = z
  .object({
    type: z.literal("text"),
    text: z.string().min(1).max(10_000),
    marks: z
      .array(richTextMarkSchema)
      .max(4)
      .optional()
      .refine(
        (marks) => !marks || new Set(marks).size === marks.length,
        "Text marks cannot be repeated.",
      ),
  })
  .strict();

const richTextLinkNodeSchema = z
  .object({
    type: z.literal("link"),
    text: z.string().min(1).max(2_000),
    href: richTextHrefSchema,
  })
  .strict();

const richTextInlineNodeSchema = z.discriminatedUnion("type", [
  richTextTextNodeSchema,
  richTextLinkNodeSchema,
]);

const richTextInlineContentSchema = z
  .array(richTextInlineNodeSchema)
  .min(1)
  .max(60);

const richTextListItemSchema = z
  .object({
    content: richTextInlineContentSchema,
  })
  .strict();

const richTextBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("paragraph"),
    content: richTextInlineContentSchema,
  }).strict(),
  z.object({
    type: z.literal("heading"),
    level: z.union([z.literal(2), z.literal(3)]),
    content: richTextInlineContentSchema,
  }).strict(),
  z.object({
    type: z.literal("bulletList"),
    items: z.array(richTextListItemSchema).min(1).max(60),
  }).strict(),
  z.object({
    type: z.literal("orderedList"),
    items: z.array(richTextListItemSchema).min(1).max(60),
  }).strict(),
  z.object({
    type: z.literal("blockquote"),
    content: richTextInlineContentSchema,
  }).strict(),
  z.object({
    type: z.literal("codeBlock"),
    language: z.enum(["text", "json", "javascript", "typescript", "bash", "sql"]).optional(),
    text: z.string().min(1).max(10_000),
  }).strict(),
  z.object({
    type: z.literal("divider"),
  }).strict(),
]);

const richTextDocumentVersionSchema = z.discriminatedUnion("schemaVersion", [
  z.object({
    schemaVersion: z.literal(1),
    blocks: z.array(richTextBlockSchema).min(1).max(120),
  }).strict(),
]);

export const richTextDocumentSchema = z.preprocess((value, context) => {
  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(value);
  } catch {
    context.addIssue({
      code: "custom",
      message: "Rich-text documents must be JSON-serializable.",
    });
    return z.NEVER;
  }

  if (
    typeof serialized !== "string" ||
    new TextEncoder().encode(serialized).byteLength > 256 * 1024
  ) {
    context.addIssue({
      code: "custom",
      message: "Rich-text documents cannot exceed 256 KiB.",
    });
    return z.NEVER;
  }

  return value;
}, richTextDocumentVersionSchema);

export type RichTextDocument = z.infer<typeof richTextDocumentSchema>;
export type RichTextBlock = z.infer<typeof richTextBlockSchema>;
export type RichTextInlineNode = z.infer<typeof richTextInlineNodeSchema>;


export const contentTranslationCreateSchema = z.object({
  locale: contentLocaleSchema,
}).strict();

export const articleDraftCreateSchema = z
  .object({
    locale: contentLocaleSchema,
    slug: contentSlugSchema,
    categoryId: z.string().trim().min(1).max(128),
    title: z.string().trim().min(8).max(180),
    excerpt: z.string().trim().min(20).max(500),
    body: richTextDocumentSchema,
    seoTitle: z.string().trim().min(1).max(70).nullable().optional(),
    seoDescription: z.string().trim().min(1).max(160).nullable().optional(),
    sourceReferenceIds: z.array(z.string().trim().min(1).max(128)).max(20).default([]),
  })
  .strict()
  .refine(
    (value) => new Set(value.sourceReferenceIds).size === value.sourceReferenceIds.length,
    "Source references must be unique.",
  );

export const articleDraftUpdateSchema = z
  .object({
    slug: contentSlugSchema.optional(),
    categoryId: z.string().trim().min(1).max(128).optional(),
    title: z.string().trim().min(8).max(180).optional(),
    excerpt: z.string().trim().min(20).max(500).optional(),
    body: richTextDocumentSchema.optional(),
    seoTitle: z.string().trim().min(1).max(70).nullable().optional(),
    seoDescription: z.string().trim().min(1).max(160).nullable().optional(),
    sourceReferenceIds: z.array(z.string().trim().min(1).max(128)).max(20).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update.")
  .refine(
    (value) =>
      value.sourceReferenceIds === undefined ||
      new Set(value.sourceReferenceIds).size === value.sourceReferenceIds.length,
    "Source references must be unique.",
  );

export const articleRevisionSnapshotSchema = z
  .object({
    schemaVersion: z.literal(1),
    locale: contentLocaleSchema,
    slug: contentSlugSchema,
    categoryId: z.string().trim().min(1).max(128),
    title: z.string().trim().min(8).max(180),
    excerpt: z.string().trim().min(20).max(500),
    body: richTextDocumentSchema,
    seoTitle: z.string().trim().min(1).max(70).nullable(),
    seoDescription: z.string().trim().min(1).max(160).nullable(),
    sourceReferenceIds: z.array(z.string().trim().min(1).max(128)).max(20),
  })
  .strict()
  .refine(
    (value) => new Set(value.sourceReferenceIds).size === value.sourceReferenceIds.length,
    "Source references must be unique.",
  );

export const articleRevisionRestoreSchema = z
  .object({
    revisionNumber: z.number().int().min(1).max(1_000_000),
  })
  .strict();

export const articleReviewReasonSchema = z
  .object({
    reason: z.string().trim().min(10).max(500),
  })
  .strict();

export const adminArticleListQuerySchema = z
  .object({
    locale: contentLocaleSchema.optional(),
    status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]).optional(),
    authorId: z.string().trim().min(1).max(128).optional(),
    sort: z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]).default("updated-desc"),
    q: adminContentSearchSchema,
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();


export const sourceReferenceCreateSchema = z
  .object({
    canonicalUrl: publicSourceUrlSchema,
    title: z.string().trim().min(2).max(180),
    publisher: z.string().trim().min(1).max(120).nullable().optional(),
    publishedAt: z.string().datetime().nullable().optional(),
  })
  .strict();

export const sourceReferenceUpdateSchema = z
  .object({
    canonicalUrl: publicSourceUrlSchema.optional(),
    title: z.string().trim().min(2).max(180).optional(),
    publisher: z.string().trim().min(1).max(120).nullable().optional(),
    publishedAt: z.string().datetime().nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one Source metadata field to update.");

export const sourceReferenceListQuerySchema = z
  .object({
    q: adminContentSearchSchema,
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(30),
  })
  .strict();


const articleCategoryKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase ASCII letters, numbers and single hyphens.");

export const articleCategoryCreateSchema = z
  .object({
    key: articleCategoryKeySchema,
    locale: contentLocaleSchema,
    label: z.string().trim().min(2).max(80),
    slug: contentSlugSchema,
  })
  .strict();

export const articleCategoryTranslationCreateSchema = z
  .object({
    locale: contentLocaleSchema,
    label: z.string().trim().min(2).max(80),
    slug: contentSlugSchema,
  })
  .strict();
