import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import {
  linkTelegramStaff,
  deactivateAdminUser,
  reactivateAdminUser,
  updateAdminUserRole,
} from "@/modules/identity/admin-team-service";
import { z } from "zod";
import { ADMIN_ROLES } from "@/modules/identity/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ adminId: string }> };

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("telegram"), id: z.string().nullable(), previous: z.string().nullable() }).strict(),
  z.object({ action: z.literal("role"), role: z.enum(ADMIN_ROLES) }).strict(),
  z.object({ action: z.literal("deactivate"), reason: z.string().trim().min(3).max(300) }).strict(),
  z.object({ action: z.literal("reactivate") }).strict(),
]);

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { adminId } = await context.params;
    const parsed = actionSchema.parse(await readAdminJsonBody(request));
    switch (parsed.action) {
      case "telegram":
        return linkTelegramStaff(adminId, parsed.id, parsed.previous);
      case "role":
        return updateAdminUserRole(adminId, { role: parsed.role });
      case "deactivate":
        return deactivateAdminUser(adminId, { reason: parsed.reason });
      case "reactivate":
        return reactivateAdminUser(adminId);
    }
  });
}
