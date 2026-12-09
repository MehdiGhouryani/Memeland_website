import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import {
  getAdminUserWithSessions,
  revokeAdminSession,
  revokeAllAdminSessions,
} from "@/modules/identity/admin-team-service";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ adminId: string }> };

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("revoke"), sessionId: z.string().min(1).max(128) }).strict(),
  z.object({ action: z.literal("revoke-all") }).strict(),
]);

export async function GET(_request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { adminId } = await context.params;
    return getAdminUserWithSessions(adminId);
  });
}

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { adminId } = await context.params;
    const parsed = actionSchema.parse(await readAdminJsonBody(request));
    return parsed.action === "revoke"
      ? revokeAdminSession(adminId, parsed.sessionId)
      : revokeAllAdminSessions(adminId);
  });
}
