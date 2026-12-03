import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test("bot integration stays disabled by default", async () => {
  const env = await readFile(join(root, ".env.example"), "utf8");
  assert.match(env, /^BOT_INTEGRATION_ENABLED="false"$/m);
});

test("public application contains no placeholder contact or sample content", async () => {
  const files = await sourceFiles(join(root, "src", "app"));
  const forbidden = /memeland\.example|lorem ipsum|replace with .*before launch/i;
  const matches = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (forbidden.test(content)) matches.push(file.replace(root + "/", ""));
  }
  assert.deepEqual(matches, []);
});

test("project control file exists", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /Single source of truth/);
  assert.match(project, /MVP delivery roadmap/);
});

test("committed npm lockfile matches the package manifest", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
  assert.equal(lock.lockfileVersion, 3);
  assert.deepEqual(lock.packages[""].dependencies, manifest.dependencies);
  assert.deepEqual(lock.packages[""].devDependencies, manifest.devDependencies);
});

test("Prisma packages are aligned to the supported version", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  assert.equal(manifest.dependencies["@prisma/client"], "7.10.1");
  assert.equal(manifest.dependencies["@prisma/adapter-pg"], "7.10.1");
  assert.equal(manifest.devDependencies.prisma, "7.10.1");
  assert.equal(manifest.overrides["@prisma/config"].effect, "3.22.1");
});

test("Prisma 7 uses config-owned connection settings and generated client output", async () => {
  const schema = await readFile(join(root, "prisma", "schema.prisma"), "utf8");
  const config = await readFile(join(root, "prisma.config.ts"), "utf8");
  assert.match(schema, /provider = "prisma-client"/);
  assert.match(schema, /output\s*= "\.\.\/src\/generated\/prisma"/);
  assert.doesNotMatch(schema, /directUrl\s*=/);
  assert.match(config, /env\("DIRECT_URL"\)/);
});

test("project control file defines modular boundaries and security gates", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /feature-first modular monolith/i);
  assert.match(project, /Data Access Layer \(DAL\)/);
  assert.match(project, /OWASP ASVS 5\.0 Level 2/);
  assert.match(project, /Safe change strategy/);
  assert.match(project, /negative security tests/i);
});

test("runtime environment access is isolated behind the server-only config boundary", async () => {
  const files = [
    ...await sourceFiles(join(root, "src", "app")),
    ...await sourceFiles(join(root, "src", "lib")),
  ];
  const directReads = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (file.endsWith(join("lib", "env.ts"))) {
      assert.match(content, /^import ["']server-only["'];/);
      continue;
    }
    if (/process\.env/.test(content)) directReads.push(file.replace(root + "/", ""));
  }
  assert.deepEqual(directReads, []);
});

test("site metadata uses the validated canonical application URL", async () => {
  const layout = await readFile(join(root, "src", "app", "layout.tsx"), "utf8");
  const example = await readFile(join(root, ".env.example"), "utf8");
  assert.match(layout, /metadataBase:\s*new URL\(env\.APP_URL\)/);
  assert.doesNotMatch(layout, /process\.env/);
  assert.match(example, /^APP_URL=/m);
  assert.doesNotMatch(example, /^NEXT_PUBLIC_SITE_URL=/m);
});

test("public SEO metadata has a canonical origin and safe organization identity", async () => {
  const layout = await readFile(join(root, "src", "app", "layout.tsx"), "utf8");
  const home = await readFile(join(root, "src", "app", "page.tsx"), "utf8");
  const jsonLd = await readFile(join(root, "src", "components", "json-ld.tsx"), "utf8");
  assert.match(layout, /metadataBase:\\s*new URL\\(env\\.APP_URL\\)/);
  assert.match(layout, /openGraph:/);
  assert.match(layout, /twitter:/);
  assert.match(layout, /"@type": "Organization"/);
  assert.match(layout, /"@type": "WebSite"/);
  assert.match(layout, /publisher:/);
  assert.match(home, /canonical: "\/"/);
  assert.match(jsonLd, /replace\\(\/<\\/g, "\\\\u003c"\\)/);
});

test("robots policy allows search discovery while keeping AI training policy separate", async () => {
  const robots = await readFile(join(root, "src", "app", "robots.ts"), "utf8");
  assert.match(robots, /userAgent: "\*"/);
  assert.match(robots, /userAgent: "OAI-SearchBot"[\\s\\S]*?allow: "\/"/);
  assert.match(robots, /userAgent: "GPTBot"[\\s\\S]*?disallow: "\/"/);
  assert.match(robots, /sitemap:/);
  assert.match(robots, /env\\.APP_URL/);
});

test("sitemap contains only intentionally indexable public pages", async () => {
  const sitemap = await readFile(join(root, "src", "app", "sitemap.ts"), "utf8");
  assert.match(sitemap, /indexablePaths = \\[\s*"\/",\s*"\/about"/);
  assert.match(sitemap, /new URL\\(path, env\\.APP_URL\\)/);
});

test("empty public content sections are not indexed until substantive content exists", async () => {
  for (const route of ["contact", "projects", "research", "track-record"]) {
    const page = await readFile(join(root, "src", "app", route, "page.tsx"), "utf8");
    assert.match(page, /robots: \\{ index: false, follow: true \\}/, route);
    assert.match(page, /canonical:/, route);
  }
  const about = await readFile(join(root, "src", "app", "about", "page.tsx"), "utf8");
  assert.doesNotMatch(about, /index: false/);
});

test("project control file requires evidence-led SEO, GEO and AEO foundations", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /SEO, GEO and AEO contract/);
  assert.match(project, /OAI-SearchBot/);
  assert.match(project, /IndexNow/);
  assert.match(project, /visible content/);
  assert.match(project, /No ranking or citation guarantees/);
});
