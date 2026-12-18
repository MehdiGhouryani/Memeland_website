import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/market-quotes.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText.replace('import "server-only";', "");
const { parseQuotes, quotes } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
const now = Date.UTC(2026, 11, 18);
const row = (id, symbol) => ({ id, symbol, prices: { USD: "12.34" } });
const feed = { meta: { synced_at: new Date(now).toISOString() }, data: {
  bitcoin: row("90", "BTC"), ethereum: row("80", "ETH"), solana: row("48543", "SOL"),
} };

test("quotes must be complete, positive, correctly identified and recent", () => {
  assert.equal(parseQuotes(feed, now).prices.ETH, 12.34);
  for (const value of ["0", "-1", "NaN", "1e999", ""]) {
    const bad = structuredClone(feed);
    bad.data.bitcoin.prices.USD = value;
    assert.throws(() => parseQuotes(bad, now));
  }
  assert.throws(() => parseQuotes({ ...feed, data: {} }, now));
  assert.throws(() => parseQuotes({ ...feed, data: { ...feed.data, bitcoin: feed.data.solana } }, now));
  assert.throws(() => parseQuotes(feed, now - 60000));
  assert.throws(() => parseQuotes(feed, now + 1800000));
});

test("concurrent readers share a fetch and outages expire cached prices", async t => {
  let time = now;
  t.mock.method(Date, "now", () => time);
  const fetch = t.mock.method(globalThis, "fetch", async () => time === now ? Response.json(feed) : new Response(null, { status: 503 }));
  const results = await Promise.all(Array.from({ length: 10 }, quotes));
  assert.ok(results.every(x => x.stale === false));
  assert.equal(fetch.mock.callCount(), 1);
  time += 300000;
  assert.equal((await quotes()).stale, true);
  await quotes();
  assert.equal(fetch.mock.callCount(), 2);
  time += 1500000;
  assert.equal(await quotes(), null);
});
