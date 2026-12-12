import test from "node:test";
import assert from "node:assert/strict";
import {
  checkPayloadBudgets,
  classifyAssetPath,
  summarizeSharedAssets,
} from "../scripts/lib/browser-performance-baseline.mjs";

test("browser performance baseline classifies JS, CSS, font and image assets", () => {
  assert.equal(classifyAssetPath("/_next/static/chunks/app.js"), "js");
  assert.equal(classifyAssetPath("/_next/static/chunks/site.css"), "css");
  assert.equal(classifyAssetPath("/_next/static/media/estedad.woff2"), "font");
  assert.equal(classifyAssetPath("/brand/memeland-hero.webp"), "image");
  assert.equal(
    classifyAssetPath("/_next/image", "?url=%2Fbrand%2Fmemeland-hero.webp&w=640&q=75"),
    "image",
  );
  assert.equal(classifyAssetPath("/api/public/calls"), null);
});

test("browser performance baseline identifies the largest assets shared across routes and profiles", () => {
  const shared = {
    url: "/_next/static/chunks/shared.js",
    type: "js",
    transferSizeBytes: 1200,
    encodedBodySizeBytes: 1100,
    decodedBodySizeBytes: 3200,
  };
  const sharedCss = {
    url: "/_next/static/css/site.css",
    type: "css",
    transferSizeBytes: 500,
    encodedBodySizeBytes: 450,
    decodedBodySizeBytes: 1600,
  };
  const sharedFont = {
    url: "/_next/static/media/inter.woff2",
    type: "font",
    transferSizeBytes: 700,
    encodedBodySizeBytes: 650,
    decodedBodySizeBytes: 900,
  };

  const result = summarizeSharedAssets([
    { profile: "desktop", name: "home-fa", assets: [shared, sharedCss, sharedFont] },
    { profile: "desktop", name: "home-en", assets: [shared, sharedCss, sharedFont] },
    {
      profile: "mobile",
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

  assert.equal(result.length, 3);
  assert.equal(result[0].url, "/_next/static/chunks/shared.js");
  assert.equal(result[0].routeCount, 3);
  assert.deepEqual(result[0].routes, ["desktop/home-en", "desktop/home-fa", "mobile/article-en"]);
  assert.equal(result[0].encodedBodySizeBytes, 1100);
  assert.equal(result[1].type, "font");
  assert.equal(result[1].routeCount, 2);
  assert.equal(result[2].url, "/_next/static/css/site.css");
  assert.equal(result[2].routeCount, 2);
});

test("lab budgets flag missing measurements and compressed asset growth", () => {
  const desktop = {
    medianJsEncodedBodyBytes: 162985,
    medianCssEncodedBodyBytes: 18346,
    medianFontEncodedBodyBytes: 180880,
  };
  assert.doesNotThrow(() => checkPayloadBudgets({ desktop }));
  for (const metric of Object.keys(desktop)) {
    for (const measurement of [0, NaN, 500000]) {
      assert.throws(() => checkPayloadBudgets({ desktop: { ...desktop, [metric]: measurement } }), new RegExp(metric));
    }
  }
});
