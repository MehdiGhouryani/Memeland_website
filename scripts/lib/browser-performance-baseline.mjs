import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

function rounded(value) {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
}

export function summarizeSharedAssets(routeReports) {
  const assetsByPath = new Map();

  for (const route of routeReports) {
    for (const asset of route.assets) {
      const current = assetsByPath.get(asset.url);
      if (current) {
        current.routes.add(route.name);
        current.transferSizeBytes = Math.max(current.transferSizeBytes, asset.transferSizeBytes);
        current.encodedBodySizeBytes = Math.max(current.encodedBodySizeBytes, asset.encodedBodySizeBytes);
        current.decodedBodySizeBytes = Math.max(current.decodedBodySizeBytes, asset.decodedBodySizeBytes);
      } else {
        assetsByPath.set(asset.url, {
          url: asset.url,
          type: asset.type,
          transferSizeBytes: asset.transferSizeBytes,
          encodedBodySizeBytes: asset.encodedBodySizeBytes,
          decodedBodySizeBytes: asset.decodedBodySizeBytes,
          routes: new Set([route.name]),
        });
      }
    }
  }

  return [...assetsByPath.values()]
    .filter((asset) => asset.routes.size > 1)
    .map((asset) => ({
      url: asset.url,
      type: asset.type,
      routeCount: asset.routes.size,
      routes: [...asset.routes].sort(),
      transferSizeBytes: asset.transferSizeBytes,
      encodedBodySizeBytes: asset.encodedBodySizeBytes,
      decodedBodySizeBytes: asset.decodedBodySizeBytes,
    }))
    .sort((a, b) =>
      b.routeCount - a.routeCount ||
      b.encodedBodySizeBytes - a.encodedBodySizeBytes ||
      a.url.localeCompare(b.url),
    );
}

export async function captureBrowserPerformanceBaseline({
  browser,
  origin,
  routes,
  outputPath,
}) {
  const baseOrigin = new URL(origin).origin;
  const routeReports = [];

  for (const route of routes) {
    const target = new URL(route.path, baseOrigin);
    if (target.origin !== baseOrigin) {
      throw new Error(`Performance route must stay on the local origin: ${route.name}`);
    }

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });

    try {
      const page = await context.newPage();
      await page.addInitScript(() => {
        const metrics = { lcpMs: null, cls: 0 };
        Object.defineProperty(window, "__memelandPerformanceMetrics", {
          value: metrics,
          configurable: false,
        });

        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) metrics.lcpMs = entry.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        } catch {}

        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) metrics.cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch {}
      });

      const response = await page.goto(target.href, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      if (!response?.ok()) {
        throw new Error(
          `Performance route ${route.name} returned ${response?.status() ?? "no response"}`,
        );
      }

      await page.waitForLoadState("load", { timeout: 15000 }).catch(() => undefined);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(750);

      const measurement = await page.evaluate(() => {
        const navigation = performance.getEntriesByType("navigation")[0];
        const paint = performance.getEntriesByType("paint");
        const assets = performance.getEntriesByType("resource").flatMap((entry) => {
          let url;
          try {
            url = new URL(entry.name);
          } catch {
            return [];
          }
          if (url.origin !== location.origin) return [];
          const type = url.pathname.endsWith(".js")
            ? "js"
            : url.pathname.endsWith(".css") ? "css" : null;
          if (!type) return [];

          return [{
            url: url.pathname,
            type,
            transferSizeBytes: entry.transferSize || 0,
            encodedBodySizeBytes: entry.encodedBodySize || 0,
            decodedBodySizeBytes: entry.decodedBodySize || 0,
            durationMs: Number.isFinite(entry.duration) ? Math.round(entry.duration * 10) / 10 : null,
            servedFromCache: entry.transferSize === 0 && entry.decodedBodySize > 0,
          }];
        });

        const metrics = window.__memelandPerformanceMetrics ?? { lcpMs: null, cls: null };
        const firstContentfulPaint = paint.find((entry) => entry.name === "first-contentful-paint");

        return {
          timings: {
            ttfbMs: navigation ? Math.round(navigation.responseStart * 10) / 10 : null,
            domContentLoadedMs: navigation ? Math.round(navigation.domContentLoadedEventEnd * 10) / 10 : null,
            loadEventMs: navigation?.loadEventEnd ? Math.round(navigation.loadEventEnd * 10) / 10 : null,
            fcpMs: firstContentfulPaint ? Math.round(firstContentfulPaint.startTime * 10) / 10 : null,
            lcpMs: Number.isFinite(metrics.lcpMs) ? Math.round(metrics.lcpMs * 10) / 10 : null,
            cls: Number.isFinite(metrics.cls) ? Math.round(metrics.cls * 1000) / 1000 : null,
          },
          assets,
        };
      });

      const jsAssets = measurement.assets.filter((asset) => asset.type === "js");
      const cssAssets = measurement.assets.filter((asset) => asset.type === "css");
      const sum = (assets, key) => assets.reduce((total, asset) => total + asset[key], 0);

      routeReports.push({
        name: route.name,
        path: route.path,
        status: response.status(),
        timings: measurement.timings,
        assetCount: measurement.assets.length,
        jsAssetCount: jsAssets.length,
        cssAssetCount: cssAssets.length,
        jsTransferBytes: sum(jsAssets, "transferSizeBytes"),
        cssTransferBytes: sum(cssAssets, "transferSizeBytes"),
        jsEncodedBodyBytes: sum(jsAssets, "encodedBodySizeBytes"),
        cssEncodedBodyBytes: sum(cssAssets, "encodedBodySizeBytes"),
        totalClientAssetTransferBytes: sum(measurement.assets, "transferSizeBytes"),
        totalClientAssetEncodedBodyBytes: sum(measurement.assets, "encodedBodySizeBytes"),
        assets: measurement.assets,
      });
    } finally {
      await context.close();
    }
  }

  const report = {
    schemaVersion: 1,
    measurement: "First-view browser lab run against the production Next.js server",
    generatedAt: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      browserVersion: browser.version(),
      viewport: "1440x900",
      deviceScaleFactor: 1,
      cachePolicy: "isolated fresh browser context per route",
      networkAndCpuThrottling: "none",
      origin: baseOrigin,
      commit: process.env.GITHUB_SHA ?? null,
      workflowRunId: process.env.GITHUB_RUN_ID ?? null,
    },
    caveats: [
      "This is a repeatable CI lab baseline, not real-user field data.",
      "Resource sizes include same-origin JavaScript and CSS only; image, font, and third-party transfers are excluded from the client-asset totals.",
      "Transfer sizes are reported as observed by the browser Resource Timing API and can be zero for cache-served resources.",
      "LCP and CLS are first-view samples from this CI machine without network or CPU throttling; INP and field Core Web Vitals are not measured.",
      "Public detail routes use isolated synthetic CI fixtures and are not evidence of production editorial content.",
    ],
    summary: {
      routeCount: routeReports.length,
      medianJsTransferBytes: median(routeReports.map((route) => route.jsTransferBytes)),
      medianCssTransferBytes: median(routeReports.map((route) => route.cssTransferBytes)),
      medianClientAssetTransferBytes: median(routeReports.map((route) => route.totalClientAssetTransferBytes)),
    },
    sharedAssets: summarizeSharedAssets(routeReports),
    routes: routeReports,
  };

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  return report;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}
