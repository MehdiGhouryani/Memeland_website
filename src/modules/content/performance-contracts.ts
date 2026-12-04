import { z } from "zod";

// Decimal values cross the API boundary as canonical base-10 strings.
// Never coerce these values to JavaScript number before exact calculation.
const canonicalDecimalPattern = /^-?(?:0|[1-9]\d*)(?:\.\d*[1-9])?$/;

export const canonicalPerformanceDecimalSchema = z
  .string()
  .min(1)
  .max(96)
  .regex(
    canonicalDecimalPattern,
    "Use a canonical decimal string without exponent notation, whitespace, plus signs, or redundant zeros.",
  )
  .refine((value) => value !== "-0", "Negative zero is not canonical.")
  .refine(
    (value) => (value.split(".")[1]?.length ?? 0) <= 64,
    "A decimal string cannot exceed 64 fractional digits.",
  );

export const positivePerformanceDecimalSchema =
  canonicalPerformanceDecimalSchema.refine(
    (value) => !value.startsWith("-") && value !== "0",
    "Value must be greater than zero.",
  );

export const nonNegativePerformanceDecimalSchema =
  canonicalPerformanceDecimalSchema.refine(
    (value) => !value.startsWith("-"),
    "Value cannot be negative.",
  );

export type CanonicalPerformanceDecimal = z.infer<
  typeof canonicalPerformanceDecimalSchema
>;
