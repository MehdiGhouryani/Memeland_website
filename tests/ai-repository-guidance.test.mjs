import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";

const read = (path) => readFileSync(path, "utf8");

test("AI entrypoint and core project contract stay concise", () => {
  const agents = read("AGENTS.md");
  const project = read("PROJECT.md");
  const map = read("docs/AI_CONTEXT_MAP.md");

  assert.ok(Buffer.byteLength(agents, "utf8") < 8_000, "AGENTS.md should remain a short router, not another project manual");
  assert.ok(Buffer.byteLength(project, "utf8") < 20_000, "PROJECT.md should remain a compact always-read contract");
  assert.match(agents, /do not load the whole repository/i);
  assert.match(agents, /do not read all docs, all tests/i);
  assert.match(project, /single source of truth/i);
  assert.match(map, /Task → source → test map/);
});

test("AI entrypoint, project contract and task map links resolve", () => {
  const docs = [
    "AGENTS.md",
    "PROJECT.md",
    "docs/AI_CONTEXT_MAP.md",
    "docs/UX_CONTRACT.md",
    "docs/SEO_CONTRACT.md",
    "docs/UNIFIED_INTEGRATION_PLAN.md",
    "README.md",
    "CONTRIBUTING.md",
    "docs/REPOSITORY_MAINTENANCE.md",
    "docs/MANUAL_RELEASE_ACCEPTANCE.md",
    "bot/README.md",
    "bot/signal_bot/site/README.md",
    "docs/README.md",
  ];

  for (const doc of docs) {
    const content = read(doc);
    const directory = dirname(doc);
    for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = match[1].split("#", 1)[0].split("?", 1)[0];
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//")) continue;
      const absolute = resolve(directory, decodeURIComponent(target));
      assert.ok(existsSync(absolute), `${doc} has a broken internal link: ${target}`);
    }
  }
});

test("legacy bot HTTP routes are explicitly isolated from runtime routing", () => {
  const siteGuide = read("bot/signal_bot/site/README.md");
  const runtime = read("bot/signal_bot/web/runtime_routes.py");
  const harness = read("bot/signal_bot/site/routes.py");
  const regression = read("bot/tests/test_runtime_surface.py");

  assert.match(siteGuide, /routes\.py.*TEST_ONLY/i);
  assert.match(harness, /never called by the bot runtime/i);
  assert.match(runtime, /register_runtime/);
  assert.match(regression, /signal_bot\.site\.routes.*not in sys\.modules/);
});


test("AI context map concrete repository paths resolve", () => {
  const map = read("docs/AI_CONTEXT_MAP.md");
  const repositoryRoots = ["src/", "bot/", "tests/", "scripts/", "prisma/", "ops/", "public/", ".github/"];
  const references = [...map.matchAll(/`([^`]+)`/g)]
    .map((match) => match[1])
    .filter((path) =>
      repositoryRoots.some((root) => path.startsWith(root)) &&
      !path.includes("*") &&
      !path.includes("{") &&
      !path.includes("}") &&
      !path.includes(" "),
    );
  const missing = references.filter((path) =>
    !existsSync(resolve(path.endsWith("/") ? path.slice(0, -1) : path)),
  );

  assert.ok(references.length > 0, "the task map should expose concrete repository paths");
  assert.deepEqual(missing, [], "the task map must not point agents to missing files or directories");
});

test("Source Library logic has a dedicated service boundary", () => {
  const articleService = read("src/modules/content/article-service.ts");
  const sourceService = read("src/modules/content/source-reference-service.ts");
  const errorModule = read("src/modules/content/article-workflow-error.ts");
  const adminApi = read("src/lib/admin-api.ts");

  assert.ok(sourceService.includes("const SOURCE_USAGE_SQL ="));
  assert.ok(sourceService.includes("export async function getAdminSourceReference"));
  assert.ok(articleService.includes('from "./source-reference-service"'));
  assert.ok(articleService.includes("export { ArticleWorkflowError };"));
  assert.doesNotMatch(articleService, /SOURCE_USAGE_SQL|SOURCE_USAGE_CURSOR_SECRET/);
  assert.ok(sourceService.includes('import { ArticleWorkflowError } from "./article-workflow-error"'));
  assert.ok(adminApi.includes('from "@/modules/content/article-workflow-error"'));
  assert.ok(errorModule.includes('this.name = "ArticleWorkflowError"'));
});
