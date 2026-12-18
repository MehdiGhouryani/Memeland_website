import "server-only";

const assets = [["bitcoin", "90", "BTC"], ["ethereum", "80", "ETH"], ["solana", "48543", "SOL"]] as const;
const endpoint = "https://api.coinlore.net/api/v2/price/?ids=bitcoin,ethereum,solana&vs=usd";
export type Quotes = { at: number; prices: Record<"BTC" | "ETH" | "SOL", number> };

export function parseQuotes(raw: unknown, now: number): Quotes {
  const feed = raw as { meta: { synced_at: string }; data: Record<string, { id: string; symbol: string; prices: { USD: string } }> };
  const stamp = feed.meta.synced_at;
  const at = Date.parse(stamp);
  if (typeof stamp !== "string" || !stamp.endsWith("Z") || !Number.isFinite(at) || at > now + 30_000 || now - at >= 1800000)
    throw Error("Invalid quote timestamp");
  const prices = { BTC: 0, ETH: 0, SOL: 0 };
  for (const [slug, id, symbol] of assets) {
    const row = feed.data[slug];
    const value = row.prices.USD;
    if (row.id !== id || row.symbol !== symbol || !/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(+value) || +value <= 0)
      throw Error("Invalid USD quote");
    prices[symbol] = +value;
  }
  return { at, prices };
}

let latest: Quotes | undefined;
let pending: Promise<void> | undefined;
let retryAt = 0;

async function refresh() {
  try {
    const response = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!response.ok) throw Error("Quote source unavailable");
    const next = parseQuotes(await response.json(), Date.now());
    if (!latest || next.at >= latest.at) latest = next;
  } catch {
    console.warn("CoinLore quote refresh failed");
  } finally {
    retryAt = Date.now() + 60_000;
  }
}

export async function quotes() {
  if (Date.now() >= retryAt) {
    pending ??= refresh().finally(() => { pending = undefined; });
    await pending;
  }
  const age = latest && Date.now() - latest.at;
  return latest && age !== undefined && age < 1800000 ? { ...latest, stale: age >= 300000 } : null;
}
