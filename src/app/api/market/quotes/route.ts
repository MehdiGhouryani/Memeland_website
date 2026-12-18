import { quotes } from "@/lib/market-quotes";

export const dynamic = "force-dynamic";
export async function GET() {
  const snapshot = await quotes();
  return Response.json(snapshot, { status: snapshot ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
