import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { prepareDatabase } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request) {
  await prepareDatabase();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  await prepareDatabase();
  return handlers.POST(request);
}
