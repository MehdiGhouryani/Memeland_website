import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const fixture = JSON.parse(read("./fixtures/research-feed.json"));

function loadModule(path, dependencies = {}) {
  const { outputText } = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  new Function("exports", "require", outputText)(result, name => dependencies[name]);
  return result;
}

function route(getPublishedArticleSummaries) {
  const { GET } = loadModule("../src/app/research/feed.json/route.ts", {
    "@/lib/env": { env: { APP_URL: "https://example.test" } },
    "@/lib/i18n/locales": loadModule("../src/lib/i18n/locales.ts"),
    "@/modules/content/public-dal": { getPublishedArticleSummaries },
  });
  return query => GET(new Request("https://proxy.test/research/feed.json" + query));
}

test("public projection uses canonical links and refreshes on every request", async () => {
  const item = fixture.items[0];
  const items = [{ title: item.title, slug: "مم", locale: "fa", publishedAt: item.date_published,
    excerpt: item.content_text, internalNotes: "private" }];
  const calls = [];
  const get = route(args => { calls.push(args); return { items }; });
  const response = await get("");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-type"), /^application\/feed\+json/);
  assert.deepEqual(await response.json(), fixture);
  const english = await (await get("?lang=en")).json();
  assert.equal(english.items[0].url, item.url.replace("/research/", "/en/research/"));
  assert.equal(english.items[0].language, "fa");
  items.pop();
  assert.deepEqual((await (await get("?lang=fa")).json()).items, []);
  assert.deepEqual(calls, ["fa","en","fa"].map(locale => ({ locale, page: 1, pageSize: 5 })));
});

test("rejects ambiguous requests and hides storage errors", async () => {
  let calls = 0;
  const get = route(() => { calls++; throw Error("private"); });
  for (const query of ["?lang=de", "?lang=en&lang=fa", "?draft=true"]) {
    assert.equal((await get(query)).status, 400);
  }
  assert.equal(calls, 0);
  const response = await get("");
  assert.equal(response.status, 503);
  assert.equal(await response.text(), "");
});

test("market exposes only published public calls, never a caller-selected audience", async () => {
  const market = JSON.parse(read("./fixtures/market-feed.json"));
  const item = market.items[0];
  const items = [{
    title: item.title, slug: "example-1", publishedAt: item.date_published, setupNumber: 1,
    opportunity: { symbol: "TEST", contractAddress: "omitted" }, internalNotes: "private",
  }];
  const queries = [];
  const { GET } = loadModule("../src/app/market/feed.json/route.ts", {
    "@/lib/env": { env: { APP_URL: "https://example.test" } },
    "@/lib/i18n/locales": loadModule("../src/lib/i18n/locales.ts"),
    "@/modules/content/public-call-dal": {
      getPublishedCallSummaries(query) {
        queries.push(query);
        if (queries.length > 3) throw Error("private");
        return { items };
      },
    },
  });
  const get = query => GET(new Request("https://proxy.test/market/feed.json" + query));
  for (const query of ["?channel=ALPHA_PLUS", "?lang=fa&lang=en", "?lang=de", "?userId=1"]) {
    assert.equal((await get(query)).status, 400);
  }
  assert.equal(queries.length, 0);
  const response = await get("?lang=en");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("content-type"), /^application\/feed\+json/);
  assert.deepEqual(await response.json(), market);
  assert.deepEqual(queries, [{ page: 1, pageSize: 5 }]);
  items[0].title = "Updated title";
  const updated = (await (await get("")).json()).items[0];
  assert.equal(updated.url, "https://example.test/calls/example-1");
  assert.equal(updated.title, "Updated title");
  items.pop();
  assert.deepEqual((await (await get("?lang=fa")).json()).items, []);
  const failure = await get("");
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), "");
});
