import { z } from "zod";

const performanceStatuses = ["DRAFT", "IN_REVIEW", "APPROVED", "REVOKED"] as const;

function optionalSearch() {
  return z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().min(2).max(100).optional(),
  );
}

export const adminPerformanceListQuerySchema = z.object({
  q: optionalSearch(),
  status: z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.enum(performanceStatuses).optional(),
  ),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

export type AdminPerformanceListQuery = z.infer<typeof adminPerformanceListQuerySchema>;
