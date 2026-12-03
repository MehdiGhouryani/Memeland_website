import { getPrismaClient } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(): Promise<Response> {
  try {
    await getPrismaClient().$queryRaw`SELECT 1`;

    return Response.json(
      { status: "ready", service: "memeland-website" },
      { headers },
    );
  } catch {
    return Response.json(
      { status: "not_ready", service: "memeland-website" },
      { status: 503, headers },
    );
  }
}
