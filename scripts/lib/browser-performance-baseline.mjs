import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export function classifyAssetPath(pathname, search = "") {
  const imageSource = new URLSearchParams(search).get("url");
  const path = (imageSource ?? pathname).split("?")[0].toLowerCase();

  if (/\.m?js$/.test(path)) return "js";
  if (/\.css$/.test(path)) return "css";
  if (/\.(?:woff2?|ttf|otf|eot)$/.test(path)) return "font";
  if (/\.(?:avif|gif|jpe?g|png|svg|webp|ico)$/.test(path)) return "image";
  if (pathname === "/_next/image" && imageSource) return "image";
  return null;
}

export function summarizeSharedAssets(routeReports) {
  const assetsByPath = new Map();

  for (const route of routeReports) {
    for (const asset of route.assets) {
      const current = assetsByPath.get(asset.url);
      if (current) {
        current.routes.add(`${route.profile}/${route.name}`);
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
          routes: new Set([`${route.profile}/${route.name}`]),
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

function sum(assets, key) {
  return assets.reduce((total, asset) => total + asset[key], 0);
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

function summarizeProfile(routes) {
  const bytes = (route, type, key = "encodedBodySizeBytes") =>
    sum(route.assets.filter((asset) => asset.type === type), key);
  const total = (route, key = "encodedBodySizeBytes") => sum(route.assets, key);

  return {
    routeCount: routes.length,
    medianJsEncodedBodyBytes: median(routes.map((route) => bytes(route, "js"))),
    medianCssEncodedBodyBytes: median(routes.map((route) => bytes(route, "css"))),
    medianFontEncodedBodyBytes: median(routes.map((route) => bytes(route, "font"))),
    medianImageEncodedBodyBytes: median(routes.map((route) => bytes(route, "image"))),
    medianStaticAssetEncodedBodyBytes: median(routes.map((route) => total(route))),
    medianStaticAssetTransferBytes: median(routes.map((route) => total(route, "transferSizeBytes"))),
  };
}

// Guard compressed payloads. Timing samples vary with runner load.
const requiredRoutes = {
  "desktop-unthrottled": [
    "home-fa", "home-en", "research-fa", "research-en", "article-detail-en",
    "opportunities-fa", "opportunity-detail-fa", "opportunity-detail-en",
    "market-fa", "market-en", "call-detail-en", "updates-fa",
  ],
  "mobile-4g-cpu4": [
    "home-fa", "home-en", "research-fa", "opportunity-detail-fa",
    "market-fa", "call-detail-en", "updates-fa",
  ],
};

export function checkPayloadBudgets(profiles, routes) {
  for (const [profile, required] of Object.entries(requiredRoutes)) {
    if (!Object.hasOwn(profiles, profile)) throw new Error(`Missing profile: ${profile}`);
    const samples = routes.filter((route) => route.profile === profile);
    if (profiles[profile].routeCount !== samples.length) {
      throw new Error(`Inconsistent route count: ${profile}`);
    }
    for (const name of required) {
      const matches = samples.filter((sample) => sample.name === name);
      if (matches.length !== 1) throw new Error(`Expected one measurement for ${profile}/${name}`);
      const [sample] = matches;
      // Synthetic fixtures use either Estedad or the Latin subset plus the brand face.
      const caps = {
        jsEncodedBodyBytes: 200_000,
        cssEncodedBodyBytes: 25_000,
        fontEncodedBodyBytes: name.endsWith("-fa") ? 165_000 : 255_000,
      };
      for (const [metric, cap] of Object.entries(caps)) {
        const value = sample[metric];
        if (!Number.isSafeInteger(value) || value <= 0 || value > cap) {
          throw new Error(`${profile}/${name} ${metric}: ${value} bytes (expected 1–${cap})`);
        }
      }
    }
  }
  const limits = {
    medianJsEncodedBodyBytes: 190_000,
    medianCssEncodedBodyBytes: 23_000,
    medianFontEncodedBodyBytes: 220_000,
  };
  for (const [name, profile] of Object.entries(profiles)) {
    for (const [metric, limit] of Object.entries(limits)) {
      const bytes = profile[metric];
      if (!Number.isFinite(bytes) || bytes <= 0 || bytes > limit) {
        throw new Error(`${name} ${metric}: ${bytes} bytes (expected 1–${limit})`);
      }
    }
  }
}

export async function captureBrowserPerformanceBaseline({
  browser,
  origin,
  profiles,
  outputPath,
}) {
  const baseOrigin = new URL(origin).origin;
  const routeReports = [];

  for (const profile of profiles) {
    for (const route of profile.routes) {
      const target = new URL(route.path, baseOrigin);
      if (target.origin !== baseOrigin) {
        throw new Error(`Performance route must stay on the local origin: ${route.name}`);
      }

      const context = await browser.newContext({
        viewport: profile.viewport,
        deviceScaleFactor: 1,
        isMobile: profile.isMobile ?? false,
        hasTouch: profile.isMobile ?? false,
      });

      try {
        const page = await context.newPage();
        if (profile.throttling) {
          const cdp = await context.newCDPSession(page);
          await cdp.send("Network.enable");
          await cdp.send("Network.emulateNetworkConditions", {
            offline: false,
            latency: profile.throttling.latencyMs,
            downloadThroughput: profile.throttling.downloadBytesPerSecond,
            uploadThroughput: profile.throttling.uploadBytesPerSecond,
            connectionType: "cellular4g",
          });
          await cdp.send("Emulation.setCPUThrottlingRate", {
            rate: profile.throttling.cpuSlowdownRate,
          });
        }

        await page.addInitScript(() => {
          const metrics = {
            lcpMs: null,
            lcpResourceUrl: null,
            lcpElement: null,
            cls: 0,
            clsEntries: [],
          };
          Object.defineProperty(window, "__memelandPerformanceMetrics", {
            value: metrics,
            configurable: false,
          });

          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                metrics.lcpMs = entry.startTime;
                metrics.lcpResourceUrl = entry.url || null;
                const element = entry.element;
                metrics.lcpElement = element ? {
                  tagName: element.tagName.toLowerCase(),
                  id: element.id || null,
                  className: typeof element.className === "string"
                    ? element.className.slice(0, 160)
                    : null,
                } : null;
              }
            }).observe({ type: "largest-contentful-paint", buffered: true });
          } catch {}

          try {
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (entry.hadRecentInput) continue;
                metrics.cls += entry.value;
                if (metrics.clsEntries.length >= 8) continue;
                const rect = (value) => value ? {
                  x: Math.round(value.x * 10) / 10,
                  y: Math.round(value.y * 10) / 10,
                  width: Math.round(value.width * 10) / 10,
                  height: Math.round(value.height * 10) / 10,
                } : null;
                metrics.clsEntries.push({
                  startTimeMs: Math.round(entry.startTime * 10) / 10,
                  value: Math.round(entry.value * 10000) / 10000,
                  sources: (entry.sources ?? []).slice(0, 5).map((source) => {
                    const node = source.node;
                    const element = node && node.nodeType === Node.ELEMENT_NODE ? node : null;
                    const parent = element?.parentElement ?? null;
                    return {
                      nodeName: node?.nodeName?.toLowerCase() ?? null,
                      tagName: element?.tagName?.toLowerCase() ?? null,
                      id: element?.getAttribute("id") || null,
                      className: element?.getAttribute("class")?.slice(0, 160) || null,
                      text: element?.textContent?.trim().replace(/\s+/g, " ").slice(0, 100) || null,
                      parentTagName: parent?.tagName?.toLowerCase() ?? null,
                      parentClassName: parent?.getAttribute("class")?.slice(0, 120) || null,
                      previousRect: rect(source.previousRect),
                      currentRect: rect(source.currentRect),
                    };
                  }),
                });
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
            `Performance route ${route.name} returned ${response?.status() ?? "no response"} in ${profile.name}`,
          );
        }

        await page.waitForLoadState("load", { timeout: 30000 }).catch(() => undefined);
        await page.evaluate(async () => {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 5000)),
          ]);
        });
        await page.waitForTimeout(profile.postLoadQuietWindowMs ?? 2500);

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
            const path = url.pathname;
            const search = url.search;
            const imageSource = new URLSearchParams(search).get("url");
            const candidatePath = (imageSource ?? path).split("?")[0].toLowerCase();
            const type = /\.m?js$/.test(candidatePath)
              ? "js"
              : /\.css$/.test(candidatePath)
                ? "css"
                : /\.(?:woff2?|ttf|otf|eot)$/.test(candidatePath)
                  ? "font"
                  : /\.(?:avif|gif|jpe?g|png|svg|webp|ico)$/.test(candidatePath)
                    ? "image"
                    : path === "/_next/image" && imageSource
                      ? "image"
                      : null;
            if (!type) return [];

            return [{
              url: path + search,
              type,
              initiatorType: entry.initiatorType,
              transferSizeBytes: entry.transferSize || 0,
              encodedBodySizeBytes: entry.encodedBodySize || 0,
              decodedBodySizeBytes: entry.decodedBodySize || 0,
              startTimeMs: Number.isFinite(entry.startTime) ? Math.round(entry.startTime * 10) / 10 : null,
              responseEndMs: Number.isFinite(entry.responseEnd) ? Math.round(entry.responseEnd * 10) / 10 : null,
              durationMs: Number.isFinite(entry.duration) ? Math.round(entry.duration * 10) / 10 : null,
              servedFromCache: entry.transferSize === 0 && entry.decodedBodySize > 0,
            }];
          });

          const metrics = window.__memelandPerformanceMetrics ?? {
            lcpMs: null, lcpResourceUrl: null, lcpElement: null, cls: null, clsEntries: [],
          };
          const firstContentfulPaint = paint.find((entry) => entry.name === "first-contentful-paint");
          const interUsage = Array.from(document.querySelectorAll("body *"))
            .filter((element) => {
              const style = getComputedStyle(element);
              const rect = element.getBoundingClientRect();
              const firstFamily = style.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "").toLowerCase();
              return firstFamily === "inter" &&
                style.display !== "none" &&
                style.visibility !== "hidden" &&
                rect.width > 0 &&
                rect.height > 0;
            })
            .map((element) => {
              const style = getComputedStyle(element);
              const parent = element.parentElement;
              return {
                tagName: element.tagName.toLowerCase(),
                className: typeof element.className === "string" ? element.className.slice(0, 160) : null,
                id: element.id || null,
                dir: element.getAttribute("dir"),
                lang: element.getAttribute("lang"),
                fontFamily: style.fontFamily,
                fontSize: style.fontSize,
                fontWeight: style.fontWeight,
                text: element.textContent?.trim().replace(/\s+/g, " ").slice(0, 100) || null,
                parentTagName: parent?.tagName.toLowerCase() ?? null,
                parentClassName: parent && typeof parent.className === "string" ? parent.className.slice(0, 140) : null,
              };
            });

          return {
            timings: {
              ttfbMs: navigation
                ? Math.round((navigation.responseStart - navigation.requestStart) * 10) / 10
                : null,
              domContentLoadedMs: navigation ? Math.round(navigation.domContentLoadedEventEnd * 10) / 10 : null,
              loadEventMs: navigation?.loadEventEnd ? Math.round(navigation.loadEventEnd * 10) / 10 : null,
              fcpMs: firstContentfulPaint ? Math.round(firstContentfulPaint.startTime * 10) / 10 : null,
              lcpMs: Number.isFinite(metrics.lcpMs) ? Math.round(metrics.lcpMs * 10) / 10 : null,
              lcpResourceUrl: metrics.lcpResourceUrl,
              lcpElement: metrics.lcpElement,
              cls: Number.isFinite(metrics.cls) ? Math.round(metrics.cls * 1000) / 1000 : null,
              clsEntries: metrics.clsEntries,
            },
            loadedFonts: Array.from(document.fonts)
              .filter((font) => font.status === "loaded")
              .map((font) => ({ family: font.family, weight: font.weight, style: font.style })),
            fontUsageCount: interUsage.length,
            fontUsage: interUsage.slice(0, 24),
            assets,
          };
        });

        const jsAssets = measurement.assets.filter((asset) => asset.type === "js");
        const cssAssets = measurement.assets.filter((asset) => asset.type === "css");
        const fontAssets = measurement.assets.filter((asset) => asset.type === "font");
        const imageAssets = measurement.assets.filter((asset) => asset.type === "image");

        routeReports.push({
          profile: profile.name,
          name: route.name,
          path: route.path,
          viewport: `${profile.viewport.width}x${profile.viewport.height}`,
          status: response.status(),
          timings: measurement.timings,
          loadedFonts: measurement.loadedFonts,
          fontUsageCount: measurement.fontUsageCount,
          fontUsage: measurement.fontUsage,
          assetCount: measurement.assets.length,
          jsAssetCount: jsAssets.length,
          cssAssetCount: cssAssets.length,
          fontAssetCount: fontAssets.length,
          imageAssetCount: imageAssets.length,
          jsTransferBytes: sum(jsAssets, "transferSizeBytes"),
          cssTransferBytes: sum(cssAssets, "transferSizeBytes"),
          fontTransferBytes: sum(fontAssets, "transferSizeBytes"),
          imageTransferBytes: sum(imageAssets, "transferSizeBytes"),
          jsEncodedBodyBytes: sum(jsAssets, "encodedBodySizeBytes"),
          cssEncodedBodyBytes: sum(cssAssets, "encodedBodySizeBytes"),
          fontEncodedBodyBytes: sum(fontAssets, "encodedBodySizeBytes"),
          imageEncodedBodyBytes: sum(imageAssets, "encodedBodySizeBytes"),
          totalStaticAssetTransferBytes: sum(measurement.assets, "transferSizeBytes"),
          totalStaticAssetEncodedBodyBytes: sum(measurement.assets, "encodedBodySizeBytes"),
          assets: measurement.assets,
        });
      } finally {
        await context.close();
      }
    }
  }

  const profileSummaries = Object.fromEntries(
    profiles.map((profile) => [
      profile.name,
      summarizeProfile(routeReports.filter((route) => route.profile === profile.name)),
    ]),
  );
  const sharedAssets = summarizeSharedAssets(routeReports);

  const report = {
    schemaVersion: 5,
    measurement: "First-view production-build browser lab run with desktop and throttled mobile profiles",
    generatedAt: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      browserVersion: browser.version(),
      origin: baseOrigin,
      commit: process.env.GITHUB_SHA ?? null,
      workflowRunId: process.env.GITHUB_RUN_ID ?? null,
      profiles: profiles.map((profile) => ({
        name: profile.name,
        viewport: profile.viewport,
        isMobile: profile.isMobile ?? false,
        throttling: profile.throttling ?? null,
        postLoadQuietWindowMs: profile.postLoadQuietWindowMs ?? 2500,
        cachePolicy: "isolated fresh browser context per route",
      })),
    },
    caveats: [
      "This is a repeatable CI lab baseline, not real-user field data.",
      "Same-origin JavaScript, CSS, font and image resources observed during the first view are measured; lazy images below the fold may not have loaded.",
      "Resource Timing transferSize includes response headers; encodedBodySize is the compressed response body and is the better payload comparison.",
      "LCP and CLS are lab samples after a bounded post-load quiet window; INP and field Core Web Vitals are not measured.",
      "Mobile network and CPU throttling approximate a repeatable lab profile and do not represent every user's device or connection.",
      "Public detail routes use isolated synthetic CI fixtures and are not evidence of production editorial content.",
    ],
    summary: {
      routeCount: routeReports.length,
      profiles: profileSummaries,
      largestSharedAssets: [...sharedAssets]
        .sort((a, b) => b.encodedBodySizeBytes - a.encodedBodySizeBytes || b.routeCount - a.routeCount)
        .slice(0, 20),
    },
    sharedAssets,
    routes: routeReports,
  };

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  checkPayloadBudgets(profileSummaries, routeReports);
  return report;
}
