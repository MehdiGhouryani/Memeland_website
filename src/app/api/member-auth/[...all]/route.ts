import { toNextJsHandler } from "better-auth/next-js";
import { memberEmailReady } from "@/lib/member-email";
import { memberAuth } from "@/lib/member-auth";
import { prepareDatabase } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(memberAuth);

export async function GET(request: Request) {
  await prepareDatabase();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  await prepareDatabase();
  if (!memberEmailReady && !new URL(request.url).pathname.endsWith("/sign-out")) {
    return Response.json({ error: "EMAIL_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return handlers.POST(request);
}
