import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import {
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
  z.object({ action: z.literal("role"), role: z.enum(ADMIN_ROLES) }).strict(),
  z.object({ action: z.literal("deactivate"), reason: z.string().trim().min(3).max(300) }).strict(),
  z.object({ action: z.literal("reactivate") }).strict(),
]);

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { adminId } = await context.params;
    const parsed = actionSchema.parse(await readAdminJsonBody(request));
    switch (parsed.action) {
      case "role":
        return updateAdminUserRole(adminId, { role: parsed.role });
      case "deactivate":
        return deactivateAdminUser(adminId, { reason: parsed.reason });
      case "reactivate":
        return reactivateAdminUser(adminId);
    }
  });
}
