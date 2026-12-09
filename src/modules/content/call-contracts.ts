import { z } from "zod";
import { adminContentSearchSchema, contentSlugSchema, richTextDocumentSchema } from "./contracts";
import {
  positivePerformanceDecimalSchema,
} from "./performance-contracts";

export const callDeliveryTypeSchema = z.enum(["COMMUNITY_CALL", "PERSONAL_ANALYSIS"]);
export const callHorizonSchema = z.enum(["SHORT_TERM", "MID_TERM"]);
export const callVisibilitySchema = z.enum(["PUBLIC", "ALPHA_PLUS"]);
export const callRiskLevelSchema = z.enum(["LOW", "MEDIUM", "HIGH", "EXTREME"]);
export const callEventTypeSchema = z.enum([
  "COMMENTARY",
  "ENTRY_FILLED",
  "TARGET_REACHED",
  "STOP_HIT",
  "PARTIAL_EXIT",
  "CLOSED",
  "AMENDMENT",
  "NOTE",
]);

export const callQuoteSymbolSchema = z.string().trim().min(2).max(24)
  .regex(/^[A-Z0-9][A-Z0-9._-]*$/, "Use an uppercase quote-asset symbol.");
export const callInvalidationRuleSchema = z.string().trim().min(20).max(2000);

export const callTargetLevelSchema = z.object({
  label: z.string().trim().min(1).max(60),
  price: positivePerformanceDecimalSchema,
}).strict();

const sourceReferenceIdsSchema = z.array(z.string().trim().min(1).max(128))
  .max(30)
  .refine((ids) => new Set(ids).size === ids.length, "Source references must be unique.");

function comparePositiveDecimal(a: string, b: string): number {
  const [aInteger, aFraction = ""] = a.split(".");
  const [bInteger, bFraction = ""] = b.split(".");
  const leftInteger = aInteger.replace(/^0+(?=\d)/, "");
  const rightInteger = bInteger.replace(/^0+(?=\d)/, "");
  if (leftInteger.length !== rightInteger.length) {
    return leftInteger.length < rightInteger.length ? -1 : 1;
  }
  if (leftInteger !== rightInteger) return leftInteger < rightInteger ? -1 : 1;
  const fractionLength = Math.max(aFraction.length, bFraction.length);
  const leftFraction = aFraction.padEnd(fractionLength, "0");
  const rightFraction = bFraction.padEnd(fractionLength, "0");
  if (leftFraction === rightFraction) return 0;
  return leftFraction < rightFraction ? -1 : 1;
}

export type CallTargetLevel = z.infer<typeof callTargetLevelSchema>;

export const callDraftCreateSchema = z.object({
  projectId: z.string().trim().min(1).max(128),
  setupNumber: z.coerce.number().int().min(1).max(10_000),
  slug: contentSlugSchema,
  deliveryType: callDeliveryTypeSchema,
  horizon: callHorizonSchema,
  visibility: callVisibilitySchema.default("PUBLIC"),
  title: z.string().trim().min(8).max(180),
  thesis: z.string().trim().min(40).max(12_000),
  entryMin: positivePerformanceDecimalSchema,
  entryMax: positivePerformanceDecimalSchema.nullable().optional(),
  quoteSymbol: callQuoteSymbolSchema,
  targetLevels: z.array(callTargetLevelSchema).min(1).max(12),
  invalidationPrice: positivePerformanceDecimalSchema.nullable().optional(),
  invalidationRule: callInvalidationRuleSchema,
  riskLevel: callRiskLevelSchema,
  sourceReferenceIds: sourceReferenceIdsSchema.default([]),
}).strict().superRefine((value, context) => {
  if (value.entryMax && comparePositiveDecimal(value.entryMax, value.entryMin) < 0) {
    context.addIssue({
      code: "custom",
      path: ["entryMax"],
      message: "The maximum entry must be greater than or equal to the minimum entry.",
    });
  }
  const prices = value.targetLevels.map((target) => target.price);
  if (new Set(prices).size !== prices.length) {
    context.addIssue({
      code: "custom",
      path: ["targetLevels"],
      message: "Target prices must be unique.",
    });
  }
});

export const callDraftUpdateSchema = z.object({
  slug: contentSlugSchema.optional(),
  deliveryType: callDeliveryTypeSchema.optional(),
  horizon: callHorizonSchema.optional(),
  visibility: callVisibilitySchema.optional(),
  title: z.string().trim().min(8).max(180).optional(),
  thesis: z.string().trim().min(40).max(12_000).optional(),
  entryMin: positivePerformanceDecimalSchema.optional(),
  entryMax: positivePerformanceDecimalSchema.nullable().optional(),
  quoteSymbol: callQuoteSymbolSchema.optional(),
  targetLevels: z.array(callTargetLevelSchema).min(1).max(12).optional(),
  invalidationPrice: positivePerformanceDecimalSchema.nullable().optional(),
  invalidationRule: callInvalidationRuleSchema.optional(),
  riskLevel: callRiskLevelSchema.optional(),
  sourceReferenceIds: sourceReferenceIdsSchema.optional(),
}).strict().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update.",
).superRefine((value, context) => {
  if (value.entryMin && value.entryMax && comparePositiveDecimal(value.entryMax, value.entryMin) < 0) {
    context.addIssue({
      code: "custom",
      path: ["entryMax"],
      message: "The maximum entry must be greater than or equal to the minimum entry.",
    });
  }
  if (value.targetLevels) {
    const prices = value.targetLevels.map((target) => target.price);
    if (new Set(prices).size !== prices.length) {
      context.addIssue({
        code: "custom",
        path: ["targetLevels"],
        message: "Target prices must be unique.",
      });
    }
  }
});

export const callReviewReasonSchema = z.object({
  reason: z.string().trim().min(10).max(500),
}).strict();

export const adminCallListQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(128).optional(),
  status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"]).optional(),
  visibility: callVisibilitySchema.optional(),
  authorId: z.string().trim().min(1).max(128).optional(),
  sort: z.enum(["updated-desc", "updated-asc", "title-asc", "title-desc"]).default("updated-desc"),
  q: adminContentSearchSchema,
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export const publicCallListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  symbol: z.string().trim().min(1).max(24)
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, "Use a ticker symbol without spaces or separators.")
    .transform((value) => value.toUpperCase())
    .optional(),
  horizon: callHorizonSchema.optional(),
  riskLevel: callRiskLevelSchema.optional(),
}).strict();

export const publicCallsForOpportunityQuerySchema = z.object({
  projectId: z.string().trim().min(1).max(128),
  limit: z.coerce.number().int().min(1).max(24).default(6),
}).strict();

export const publicCallSlugQuerySchema = z.object({
  slug: contentSlugSchema,
}).strict();

export const callEventCreateSchema = z.object({
  eventType: callEventTypeSchema,
  body: richTextDocumentSchema,
}).strict();
