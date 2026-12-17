import { verifySync } from "@/lib/bot-request";
import { runSync, SyncError } from "@/modules/identity/telegram-sync";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 65536 || request.headers.get("content-type") !== "application/json") {
    return new Response(null, { status: 400, headers });
  }
  const body = await request.text();
  if (!verifySync(request.headers, body)) return new Response(null, { status: 401, headers });
  try {
    return Response.json(await runSync(JSON.parse(body)), { headers });
  } catch (error) {
    if (error instanceof SyncError) {
      return Response.json({ error: error.message }, { status: error.status, headers });
    }
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 503, headers });
  }
}
