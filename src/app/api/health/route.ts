import { jsonResponse } from "@/lib/http";
export const dynamic = "force-dynamic";
export function GET() { return jsonResponse({ status: "ok", service: "memeland-website", timestamp: new Date().toISOString() }); }