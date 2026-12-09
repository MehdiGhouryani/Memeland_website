import { z } from "zod";
import { adminContentSearchSchema, contentLocaleSchema, contentSlugSchema, publicContentListQuerySchema, publicSourceUrlSchema, richTextDocumentSchema } from "./contracts";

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

export const opportunityTypeSchema = z.enum([
  "UNCLASSIFIED",
  "TOKEN",
  "PROTOCOL",
  "PRODUCT",
  "NARRATIVE",
]);

export type OpportunityType = z.infer<typeof opportunityTypeSchema>;

const opportunitySymbolFilterSchema = z.string().trim().min(1).max(24)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "Use a ticker symbol without spaces or separators.")
  .transform((value) => value.toUpperCase());

export const publicOpportunityListQuerySchema = publicContentListQuerySchema.extend({
  opportunityType: opportunityTypeSchema.optional(),
  symbol: opportunitySymbolFilterSchema.optional(),
}).strict();

export const publicProjectUpdateListQuerySchema = publicContentListQuerySchema.extend({
  search: z.string().trim().min(2).max(80).optional(),
}).strict();

const opportunitySymbolSchema = z.string().trim().min(1).max(24)
  .regex(/^[A-Z0-9][A-Z0-9._-]*$/, "Use an uppercase ticker without spaces.");
const opportunityChainIdSchema = z.string().trim().min(2).max(64)
  .regex(/^[a-z0-9][a-z0-9:_-]*$/, "Use a canonical lowercase chain identifier.");
const opportunityContractSchema = z.string().trim().min(1).max(160)
  .regex(/^[A-Za-z0-9:_-]+$/, "Use a chain-native contract/address format without whitespace.");

export const projectOpportunitySchema = z.object({
  opportunityType: opportunityTypeSchema.default("UNCLASSIFIED"),
  symbol: opportunitySymbolSchema.nullable().default(null),
  chainId: opportunityChainIdSchema.nullable().default(null),
  contractAddress: opportunityContractSchema.nullable().default(null),
  dexUrl: publicSourceUrlSchema.nullable().default(null),
  websiteUrl: publicSourceUrlSchema.nullable().default(null),
  twitterUrl: publicSourceUrlSchema.nullable().default(null),
  telegramUrl: publicSourceUrlSchema.nullable().default(null),
}).strict().superRefine((value, context) => {
  if (value.opportunityType !== "TOKEN") return;
  for (const field of ["symbol", "chainId", "contractAddress"] as const) {
    if (!value[field]) {
      context.addIssue({
        code: "custom",
        path: [field],
        message: "Token opportunities require a ticker, chain and contract address.",
      });
    }
  }
}).transform((value) => (
  value.chainId?.startsWith("eip155:") && value.contractAddress
    ? { ...value, contractAddress: value.contractAddress.toLowerCase() }
    : value
));

export const projectOpportunityPatchSchema = z.object({
  opportunityType: opportunityTypeSchema.optional(),
  symbol: opportunitySymbolSchema.nullable().optional(),
  chainId: opportunityChainIdSchema.nullable().optional(),
  contractAddress: opportunityContractSchema.nullable().optional(),
  dexUrl: publicSourceUrlSchema.nullable().optional(),
  websiteUrl: publicSourceUrlSchema.nullable().optional(),
  twitterUrl: publicSourceUrlSchema.nullable().optional(),
  telegramUrl: publicSourceUrlSchema.nullable().optional(),
}).strict();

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
  opportunity: projectOpportunitySchema.default({
    opportunityType: "UNCLASSIFIED",
    symbol: null,
    chainId: null,
    contractAddress: null,
    dexUrl: null,
    websiteUrl: null,
    twitterUrl: null,
    telegramUrl: null,
  }),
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
  opportunity: projectOpportunityPatchSchema.optional(),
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
  authorId: z.string().trim().min(1).max(128).optional(),
  sort: z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]).default("updated-desc"),
  q: adminContentSearchSchema,
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export const projectUpdateDraftCreateSchema = z.object({
  projectTranslationId: z.string().trim().min(1).max(128),
  title: z.string().trim().min(8).max(180),
  body: richTextDocumentSchema,
  sourceReferenceIds: sourceReferenceIdsSchema.default([]),
}).strict();

export const projectUpdateDraftUpdateSchema = z.object({
  title: z.string().trim().min(8).max(180).optional(),
  body: richTextDocumentSchema.optional(),
  sourceReferenceIds: sourceReferenceIdsSchema.optional(),
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
);

export const projectUpdateRevisionSnapshotSchema = z.object({
  schemaVersion: z.literal(2),
  locale: contentLocaleSchema,
  title: z.string().trim().min(8).max(180),
  body: richTextDocumentSchema,
  sourceReferenceIds: sourceReferenceIdsSchema,
}).strict();

export const projectUpdateRevisionRestoreSchema = z.object({
  revisionNumber: z.number().int().min(1).max(1_000_000),
}).strict();

export const projectRevisionSnapshotSchema = z.object({
  schemaVersion: z.literal(2),
  locale: contentLocaleSchema,
  slug: contentSlugSchema,
  name: projectNameSchema,
  summary: projectSummarySchema,
  thesis: projectThesisSchema,
  risks: projectRisksSchema,
  catalysts: projectCatalystsSchema.nullable(),
  seoTitle: z.string().trim().min(1).max(70).nullable(),
  seoDescription: z.string().trim().min(1).max(160).nullable(),
  sourceReferenceIds: sourceReferenceIdsSchema,
  opportunity: projectOpportunitySchema,
}).strict();

export const projectRevisionRestoreSchema = z.object({
  revisionNumber: z.number().int().min(1).max(1_000_000),
}).strict();


export const adminProjectUpdateListQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(128).optional(),
  locale: contentLocaleSchema.optional(),
  status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]).optional(),
  authorId: z.string().trim().min(1).max(128).optional(),
  sort: z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]).default("updated-desc"),
  q: adminContentSearchSchema,
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export type ProjectOpportunity = z.infer<typeof projectOpportunitySchema>;
