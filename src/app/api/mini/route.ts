import { NextRequest, NextResponse } from "next/server";
import { supportUrl } from "@/lib/support";
import { z } from "zod";
import { memberAccess } from "@/lib/member-session";
import { registerTelegramMember } from "@/lib/telegram-member";
import { env } from "@/lib/env";
import { panelSession, adminCookie, mappedAdmin, miniCookie, miniIdentity, registerPanel, revokePanel } from "@/lib/mini";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.enum(["profile", "admin"]), tab: z.string().uuid() }),
  z.object({ action: z.literal("start"), tab: z.string().uuid(), launch: z.string().min(1).max(16384) }),
]);
const flags = { secure: true, httpOnly: true, sameSite: "lax" as const, path: "/" };
function reply(status: number, data: object = {}) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(env.APP_URL).origin ||
      request.headers.get("content-type") !== "application/json") return reply(403);
  if (Number(request.headers.get("content-length") || Infinity) > 20000) return reply(413);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400);
  const data = parsed.data;
  const session = request.cookies.get(miniCookie)?.value;
  try {
    if (data.action === "logout") {
      const token = request.cookies.get(adminCookie)?.value;
      if (token) await revokePanel(token);
      if (session) await miniIdentity({ session, logout: true }).catch(() => null);
      const response = reply(200);
      for (const name of [miniCookie, adminCookie]) response.cookies.set(name, "", { ...flags, maxAge: 0 });
      return response;
    }
    if (!session && data.action !== "start") return reply(401);
    const profile = await miniIdentity(data.action === "start"
      ? { launch: data.launch, tab: data.tab } : { session, tab: data.tab });
    if (!profile) return reply(401);
    const admin = await mappedAdmin(profile);
    const { id, name, expires } = profile;
    if (data.action === "start") await registerTelegramMember(id, name);
    const member = await memberAccess({ telegramId: id });
    if (!member) return reply(403);
    const vip = member.hasAlphaPlus;
    const days = vip && member?.alphaPlusExpiresAt
      ? Math.ceil((member.alphaPlusExpiresAt.getTime() - Date.now()) / 86400000) : null;
    const response = reply(200, { id, name, vip, days, botVip: profile.vip, until: vip ? member?.alphaPlusExpiresAt : null, support: vip ? null : supportUrl, admin: !!admin, expires });
    const expiresAt = new Date(expires * 1000);
    if (data.action === "start") {
      response.cookies.set(miniCookie, profile.session, { ...flags, expires: expiresAt });
      response.cookies.set(adminCookie, "", { ...flags, maxAge: 0 });
    }
    if (data.action === "start" && admin) {
      await registerPanel(profile.session, admin, expiresAt);
    }
    if (data.action === "admin") {
      if (!admin || !await panelSession(profile.session)) return reply(403);
      response.cookies.set(adminCookie, profile.session, { ...flags, expires: expiresAt });
    }
    return response;
  } catch {
    return reply(503);
  }
}
