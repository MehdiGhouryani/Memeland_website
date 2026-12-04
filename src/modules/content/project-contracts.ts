import { z } from "zod";
import { contentLocaleSchema, contentSlugSchema, richTextDocumentSchema } from "./contracts";

const projectBulletSchema = z.string().trim().min(8).max(500);

const sourceReferenceIdsSchema = z
  .array(z.string().trim().min(1).max(128))
  .max(30)
  .refine((ids) => new Set(ids).size === ids.length, "Source references must be unique.");

const projectNameSchema = z.string().trim().min(3).max(140);
const projectSummarySchema = z.string().trim().min(30).max(600);
const projectThesisSchema = z.string().trim().min(80).max(12_000);
export const projectRisksSchema = z.array(projectBulletSchema).min(1).max(30);
export const projectCatalystsSchema = z.array(projectBulletSchema).max(30);

export const projectDraftCreateSchema = z.object({
  locale: contentLocaleSchema,
  slug: contentSlugSchema,
  name: projectNameSchema,
  summary: projectSummarySchema,
  thesis: projectThesisSchema,
  risks: projectRisksSchema,
  catalysts: projectCatalystsSchema.nullable().optional(),
  seoTitle: z.string().trim().min(1).max(70).nullable().optional(),
  seoDescription: z.string().trim().min(1).max(160).nullable().optional(),
  sourceReferenceIds: sourceReferenceIdsSchema.default([]),
}).strict();

export const projectDraftUpdateSchema = z.object({
  slug: contentSlugSchema.optional(),
  name: projectNameSchema.optional(),
  summary: projectSummarySchema.optional(),
  thesis: projectThesisSchema.optional(),
  risks: projectRisksSchema.optional(),
  catalysts: projectCatalystsSchema.nullable().optional(),
  seoTitle: z.string().trim().min(1).max(70).nullable().optional(),
  seoDescription: z.string().trim().min(1).max(160).nullable().optional(),
  sourceReferenceIds: sourceReferenceIdsSchema.optional(),
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
);

export const projectReviewReasonSchema = z.object({
  reason: z.string().trim().min(10).max(500),
}).strict();

export const adminProjectListQuerySchema = z.object({
  locale: contentLocaleSchema.optional(),
  status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export const projectUpdateDraftCreateSchema = z.object({
  projectTranslationId: z.string().trim().min(1).max(128),
  title: z.string().trim().min(8).max(180),
  body: richTextDocumentSchema,
}).strict();

export const projectUpdateDraftUpdateSchema = z.object({
  title: z.string().trim().min(8).max(180).optional(),
  body: richTextDocumentSchema.optional(),
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
);

export const adminProjectUpdateListQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(128).optional(),
  locale: contentLocaleSchema.optional(),
  status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();
