import { z } from "zod";

const optionalFilter = (maximum: number, minimum = 1) =>
  z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().min(minimum).max(maximum).optional(),
  );

export const adminAuditListQuerySchema = z.object({
  q: optionalFilter(100, 2),
  action: optionalFilter(100),
  actorId: optionalFilter(128),
  targetType: optionalFilter(80),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
}).strict();

export type AdminAuditListQuery = z.infer<typeof adminAuditListQuerySchema>;
