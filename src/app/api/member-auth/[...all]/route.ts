import { toNextJsHandler } from "better-auth/next-js";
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
  return handlers.POST(request);
}
