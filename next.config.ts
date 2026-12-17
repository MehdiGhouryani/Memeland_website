import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

// Keep Next's crawler list and deliver metadata before the body to Telegram too.
const nextConfig: NextConfig = {
  htmlLimitedBots: new RegExp(HTML_LIMITED_BOT_UA_RE.source + "|TelegramBot|Meta-ExternalAgent|Meta-ExternalFetcher", "i"),
  allowedDevOrigins: ["45.133.251.244"], poweredByHeader: false, reactStrictMode: true, async headers() { return [{ source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] }]; } };
export default nextConfig;