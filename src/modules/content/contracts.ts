import { z } from "zod";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";

export const contentLocaleSchema = z.enum(SUPPORTED_LOCALES);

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
