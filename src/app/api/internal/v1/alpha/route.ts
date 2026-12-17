import { verifiedAccount } from "@/lib/bot-request";
import { memberAccess } from "@/lib/member-session";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const telegramId = verifiedAccount(request.headers);
  if (!telegramId) return new Response(null, { status: 401, headers });
  const member = await memberAccess({ telegramId });
  return Response.json({
    version: 1,
    active: member?.hasAlphaPlus ?? false,
    expiresAt: member?.alphaPlusExpiresAt?.toISOString() ?? null,
  }, { headers });
}
