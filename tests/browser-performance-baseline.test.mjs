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
  assert.equal(classifyAssetPath("/brand/memeland-hero-frog.webp"), "image");
  assert.equal(
    classifyAssetPath("/_next/image", "?url=%2Fbrand%2Fmemeland-hero-frog.webp&w=640&q=75"),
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

function labFixture() {
  const desktop = ["home-fa", "home-en", "research-fa", "research-en", "article-detail-en",
    "opportunities-fa", "opportunity-detail-fa", "opportunity-detail-en", "market-fa",
    "market-en", "call-detail-en", "updates-fa"];
  const mobile = ["home-fa", "home-en", "research-fa", "opportunity-detail-fa",
    "market-fa", "call-detail-en", "updates-fa"];
  const profiles = {};
  const routes = [];
  for (const [profile, names] of [["desktop-unthrottled", desktop], ["mobile-4g-cpu4", mobile]]) {
    profiles[profile] = {
      routeCount: names.length, medianJsEncodedBodyBytes: 162985,
      medianCssEncodedBodyBytes: 18528, medianFontEncodedBodyBytes: 180880,
    };
    for (const name of names) {
      routes.push({ name, profile, jsEncodedBodyBytes: 167957,
        cssEncodedBodyBytes: 18528, fontEncodedBodyBytes: name.endsWith("-fa") ? 138844 : 222916 });
    }
  }
  return { profiles, routes };
}

test("lab requires both profiles and unique coverage even when counts match", () => {
  const { profiles, routes } = labFixture();
  assert.doesNotThrow(() => checkPayloadBudgets(profiles, routes));
  assert.throws(() => checkPayloadBudgets({}, []), /Missing profile/);
  assert.throws(() => checkPayloadBudgets({ "desktop-unthrottled": profiles["desktop-unthrottled"] }, routes), /mobile/);
  assert.throws(() => checkPayloadBudgets(profiles, routes.slice(1)), /route count/);
  routes[0].name = routes[1].name;
  assert.throws(() => checkPayloadBudgets(profiles, routes), /home-fa/);
});

test("route regressions cannot hide behind healthy medians", () => {
  for (const target of ["median", "route"]) {
    for (const asset of ["js", "css", "font"]) {
      const { profiles, routes } = labFixture();
      const sample = target === "median" ? profiles["desktop-unthrottled"] : routes[0];
      const prefix = target === "median" ? "median" + asset[0].toUpperCase() + asset.slice(1) : asset;
      const key = prefix + "EncodedBodyBytes";
      for (const value of [0, NaN, undefined, 500000]) {
        sample[key] = value;
        assert.throws(() => checkPayloadBudgets(profiles, routes), new RegExp(key));
      }
    }
  }
});
