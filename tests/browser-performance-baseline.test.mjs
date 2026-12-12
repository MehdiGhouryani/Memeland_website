import test from "node:test";
import assert from "node:assert/strict";
import { summarizeSharedAssets } from "../scripts/lib/browser-performance-baseline.mjs";

test("browser performance baseline identifies the largest assets shared across routes", () => {
  const shared = {
    url: "/_next/static/chunks/shared.js",
    type: "js",
    transferSizeBytes: 1200,
    encodedBodySizeBytes: 1100,
    decodedBodySizeBytes: 3200,
  };

  const result = summarizeSharedAssets([
    {
      name: "home-fa",
      assets: [
        shared,
        {
          url: "/_next/static/css/site.css",
          type: "css",
          transferSizeBytes: 500,
          encodedBodySizeBytes: 450,
          decodedBodySizeBytes: 1600,
        },
      ],
    },
    {
      name: "home-en",
      assets: [shared],
    },
    {
      name: "article-en",
      assets: [
        shared,
        {
          url: "/_next/static/chunks/article.js",
          type: "js",
          transferSizeBytes: 900,
          encodedBodySizeBytes: 850,
          decodedBodySizeBytes: 2000,
        },
      ],
    },
  ]);

  assert.equal(result.length, 2);
  assert.equal(result[0].url, "/_next/static/chunks/shared.js");
  assert.equal(result[0].routeCount, 3);
  assert.deepEqual(result[0].routes, ["article-en", "home-en", "home-fa"]);
  assert.equal(result[0].encodedBodySizeBytes, 1100);
  assert.equal(result[1].url, "/_next/static/css/site.css");
  assert.equal(result[1].routeCount, 1); // Shared-asset summary excludes single-route assets.
});
