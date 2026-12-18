import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("admin API exposes only route-facing helpers", async () => {
  const adminApi = await source("src/lib/admin-api.ts");

  assert.match(adminApi, /^export async function readAdminJsonBody/m);
  assert.match(adminApi, /^export async function runAdminApi/m);
  assert.doesNotMatch(adminApi, /^export class AdminApiInputError/m);
  assert.doesNotMatch(adminApi, /^export function toAdminApiErrorResponse/m);
  assert.match(adminApi, /new AdminApiInputError/);
  assert.ok(adminApi.includes("return toAdminApiErrorResponse(error)"));
});

test("all state-changing Admin APIs enforce a trusted same-origin request", async () => {
  const adminApi = await source("src/lib/admin-api.ts");
  assert.match(adminApi, /function assertAdminRequestOrigin/);
  assert.match(adminApi, /request\.headers\.get\("origin"\)/);
  assert.match(adminApi, /new URL\(env\.APP_URL\)\.origin/);
  assert.match(adminApi, /sec-fetch-site/);
  assert.match(adminApi, /export async function readAdminJsonBody\(request: Request\): Promise<unknown> \{[\s\S]*assertAdminRequestOrigin\(request\);/);

  async function collectRoutes(directory) {
    const entries = await readdir(join(root, directory), { withFileTypes: true });
    const nested = await Promise.all(entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return collectRoutes(path);
      return entry.name === "route.ts" ? [path] : [];
    }));
    return nested.flat();
  }

  const routes = await collectRoutes("src/app/api/admin");
  let bodylessMutations = 0;
  for (const path of routes) {
    const route = await source(path);
    if (!/export async function (POST|PUT|PATCH|DELETE)\s*\(/.test(route)) continue;
    // A route with an optional JSON body must also protect a bodyless request.
    if (route.includes("readAdminJsonBody(") && !route.includes("request.body")) continue;
    bodylessMutations += 1;
    assert.match(route, /export async function (POST|PUT|PATCH|DELETE)\(request: Request/,
      path + " must expose its Request to the origin guard");
    assert.match(route, /runAdminApi\([\s\S]*?,\s*200,\s*request\)/,
      path + " must pass its Request to runAdminApi");
  }
  assert.equal(bodylessMutations, 17, "every bodyless Admin mutation must be covered by the origin guard");
});

test("MemeLand is the single visible brand name and has a dedicated wordmark font", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  const layout = await source("src/app/layout.tsx");
  const brand = await source("src/components/brand-mark.tsx");
  const header = await source("src/components/site-header.tsx");
  const footer = await source("src/components/site-footer.tsx");
  const adminHeader = await source("src/components/admin-header.tsx");
  const css = await source("src/app/globals.css");

  assert.ok(messages.includes("MemeLand"));
  assert.doesNotMatch(messages, /مم‌لند|مم لند|MEMELAND/);
  assert.match(brand, /<span>Meme<\/span><span className="brand-wordmark__accent">Land<\/span>/);
  for (const component of [header, footer, adminHeader]) {
    assert.match(component, /<BrandWordmark \/>/);
  }
  assert.ok(layout.includes("SpaceGrotesk-Variable.woff2"));
  assert.match(layout, /variable: "--font-space-grotesk"/);
  assert.match(layout, /--font-space-grotesk/);
  assert.match(css, /font-family: var\(--font-space-grotesk\)/);
  assert.doesNotMatch(
    css.match(/html\[dir="rtl"\] :is\([^}]+/)?.[0] ?? "",
    /brand-wordmark/,
    "The dedicated wordmark font must not be overridden by the general Latin UI font rule.",
  );
});

test("admin overview counts all content collections from the database, not the first list page", async () => {
  const overview = await source("src/modules/identity/admin-overview-service.ts");
  const dashboard = await source("src/app/admin/page.tsx");

  for (const model of [
    "articleTranslation",
    "projectTranslation",
    "opportunityCall",
    "projectUpdateTranslation",
  ]) {
    assert.match(overview, new RegExp(model + "\\.groupBy"));
  }
  assert.match(overview, /actor\.role === "OWNER" \? \{\} : \{ authorId: actor\.id \}/);
  assert.match(dashboard, /getAdminWorkspaceOverview/);
  assert.doesNotMatch(dashboard, /listAdminArticles|first 50/i);
});

test("admin content lists expose real, bounded pagination for articles, calls and project updates", async () => {
  const pagination = await source("src/components/admin-pagination.tsx");
  const articles = await source("src/app/admin/articles/page.tsx");
  const calls = await source("src/app/admin/calls/page.tsx");
  const updates = await source("src/app/admin/project-updates/page.tsx");
  const header = await source("src/components/admin-header.tsx");

  assert.match(pagination, /rel="prev"/);
  assert.match(pagination, /rel="next"/);
  assert.match(pagination, /aria-label=\{t\(label\)\}/);
  assert.match(pagination, /\{t\("Previous"\)\}/);
  assert.match(pagination, /\{t\("Next"\)\}/);
  for (const page of [articles, calls, updates]) {
    assert.match(page, /pageSize: 20/);
    assert.match(page, /<AdminPagination/);
    assert.match(page, /Number\.isSafeInteger/);
  }
  assert.match(updates, /listAdminProjectUpdates/);
  assert.match(header, /\/admin\/project-updates/);
  assert.match(header, /messages\.navigation\.projectUpdates/);
});

test("project update admin list resolves the related opportunity in the update locale", async () => {
  const service = await source("src/modules/content/project-service.ts");
  assert.match(service, /where: visibleParentTranslation/);
  assert.match(service, /select: \{ locale: true, name: true, slug: true \}/);
  assert.match(service, /translations\.find\(\(translation\) => translation\.locale === row\.locale\)/);
});

test("authenticated Admin pages share one route-aware shell and do not render duplicate headers", async () => {
  const layout = await source("src/app/admin/layout.tsx");
  const header = await source("src/components/admin-header.tsx");
  const pages = [
    "src/app/admin/page.tsx",
    "src/app/admin/articles/page.tsx",
    "src/app/admin/projects/page.tsx",
    "src/app/admin/project-updates/page.tsx",
    "src/app/admin/calls/page.tsx",
    "src/app/admin/sources/page.tsx",
    "src/app/admin/audit/page.tsx",
    "src/app/admin/members/page.tsx",
  ];

  assert.match(layout, /getCurrentAdmin/);
  assert.match(layout, /adminUser\s*\?\s*\(/);
  assert.match(layout, /<AdminHeader displayName=\{adminUser\.displayName\} role=\{adminUser\.role\}/);
  assert.match(header, /usePathname/);
  assert.match(header, /aria-current=\{active \? "page" : undefined\}/);
  assert.match(header, /role === "OWNER"/);

  for (const path of pages) {
    assert.doesNotMatch(await source(path), /AdminHeader/, path);
  }
});

test("Admin content filters are server-backed and survive pagination", async () => {
  const filters = await source("src/components/admin-list-filters.tsx");
  const helper = await source("src/lib/admin-list-query.ts");
  const pagination = await source("src/components/admin-pagination.tsx");
  const pages = [
    "src/app/admin/articles/page.tsx",
    "src/app/admin/projects/page.tsx",
    "src/app/admin/project-updates/page.tsx",
    "src/app/admin/calls/page.tsx",
  ];
  assert.match(filters, /method="get"/);
  assert.match(helper, /parseAdminQueryValue/);
  assert.match(pagination, /new URLSearchParams\(query\)/);
  assert.match(pagination, /pageHref\(page \+ 1\)/);
  for (const path of pages) {
    const page = await source(path);
    assert.match(page, /<AdminListFilters/);
    assert.match(page, /createAdminFilterQuery/);
    assert.match(page, /filterActive/);
    assert.match(page, /listAdmin/);
  }
  for (const path of [
    "src/app/admin/articles/page.tsx",
    "src/app/admin/project-updates/page.tsx",
    "src/app/admin/calls/page.tsx",
  ]) {
    assert.match(await source(path), /query=\{filterQuery\}/);
  }
});

test("non-OWNER Call directories are restricted to the author's Public calls", async () => {
  const service = await source("src/modules/content/call-service.ts");
  assert.match(service, /actor\.role === "OWNER"[\s\S]*?visibility: "PUBLIC"/);
});

test("dashboard offers focused draft actions, hides empty queues and compresses workspace summaries", async () => {
  const dashboard = await source("src/app/admin/page.tsx");
  const overview = await source("src/modules/identity/admin-overview-service.ts");
  const header = await source("src/components/admin-header.tsx");
  const css = await source("src/app/globals.css");

  assert.match(dashboard, /getAdminWorkspaceOverview/);
  assert.match(dashboard, /href="\/admin\/articles\/new"/);
  assert.match(dashboard, /href="\/admin\/projects\/new"/);
  assert.match(dashboard, /overview\.queues\.filter/);
  assert.match(dashboard, /queue\.key !== "recent-activity"/);
  assert.match(dashboard, /activeQueues\.map/);
  assert.match(dashboard, /Everything is up to date/);
  assert.match(dashboard, /section\.href \+ "\?status=" \+ status/);
  assert.match(dashboard, /WORKSPACE_STATUSES/);
  assert.doesNotMatch(dashboard, /Owner controls/);
  assert.match(header, /contentItems/);
  assert.match(header, /ownerItems: NavigationItem\[\] = role === "OWNER"/);
  assert.match(header, /admin-nav-menu/);
  for (const href of ["/admin/members", "/admin/team", "/admin/audit", "/admin/articles/categories"]) {
    assert.ok(header.includes(href), href);
  }
  assert.match(overview, /const callScope = actor\.role === "OWNER"[\s\S]*visibility: "PUBLIC" as const/);
  assert.match(overview, /opportunityCall\.groupBy\([\s\S]*?where: callScope/);
  assert.match(css, /\.admin-dashboard__queue-grid/);
  assert.match(dashboard, /activeQueues\.length === 1/);
  assert.match(css, /\.admin-dashboard__queue-grid--single/);
  assert.match(css, /\.admin-workspace-row__statuses/);
});

test("Admin content search is bounded, server-side and retained in query pagination", async () => {
  const helper = await source("src/lib/admin-list-query.ts");
  const filters = await source("src/components/admin-list-filters.tsx");
  assert.match(helper, /normalized\.length >= 2 && normalized\.length <= 100/);
  assert.match(filters, /name="q"/);
  assert.match(filters, /maxLength=\{100\}/);
  const pages = [
    "src/app/admin/articles/page.tsx",
    "src/app/admin/projects/page.tsx",
    "src/app/admin/project-updates/page.tsx",
    "src/app/admin/calls/page.tsx",
  ];
  for (const path of pages) {
    const page = await source(path);
    assert.match(page, /parseAdminSearchQuery/);
    assert.match(page, /search=\{\{ label: "Search"/);
    assert.ok(page.includes("createAdminFilterQuery") && page.includes("q") && page.includes("sort"));
  }
  const articleService = await source("src/modules/content/article-service.ts");
  const projectService = await source("src/modules/content/project-service.ts");
  const callService = await source("src/modules/content/call-service.ts");
  for (const service of [articleService, projectService, callService]) {
    assert.match(service, /query\.q[\s\S]*?contains: query\.q/);
  }
});

test("ArticleEditor builds safe rich-text blocks with preview and unsaved-change protection", async () => {
  const editor = await source("src/modules/content/article-editor.tsx");
  const unsavedChanges = await source("src/modules/content/use-unsaved-changes.ts");
  const blockEditor = await source("src/modules/content/rich-text-block-editor.tsx");
  const renderer = await source("src/modules/content/rich-text-renderer.tsx");
  assert.match(editor, /<RichTextBlockEditor/);
  assert.match(editor, /richTextDocumentSchema\.safeParse/);
  assert.match(editor, /useUnsavedChanges\(\)/);
  assert.match(unsavedChanges, /beforeunload/);
  assert.doesNotMatch(editor, /JSON\.parse\(bodyText\)|RICH TEXT DOCUMENT · V1 JSON/);
  for (const blockType of ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "divider"]) {
    assert.ok(blockEditor.includes('value: "' + blockType + '"'), blockType);
  }
  assert.match(blockEditor, /<RichTextRenderer document=/);
  assert.match(blockEditor, /Preview/);
  assert.match(blockEditor, /Add list item/);
  assert.match(blockEditor, /\+ Link/);
  assert.doesNotMatch(renderer, /dangerouslySetInnerHTML/);
});

test("Article and Opportunity Update use the same validated rich-text block composer", async () => {
  const articleEditor = await source("src/modules/content/article-editor.tsx");
  const projectEditor = await source("src/modules/content/project-editor.tsx");
  const unsavedChanges = await source("src/modules/content/use-unsaved-changes.ts");
  const blockEditor = await source("src/modules/content/rich-text-block-editor.tsx");
  assert.match(articleEditor, /<RichTextBlockEditor/);
  assert.match(projectEditor, /<RichTextBlockEditor/);
  assert.match(projectEditor, /richTextDocumentSchema\.safeParse/);
  assert.doesNotMatch(projectEditor, /bodyText|id="project-update-body"/);
  assert.match(projectEditor, /useUnsavedChanges\(\)/);
  assert.match(unsavedChanges, /beforeunload/);
  for (const blockType of ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "divider"]) {
    assert.ok(blockEditor.includes('value: "' + blockType + '"'), blockType);
  }
  assert.match(blockEditor, /RichTextRenderer/);
  assert.match(blockEditor, /Preview/);
});

test("Article private preview is authorization-protected, noindex and reuses the public template", async () => {
  const preview = await source("src/app/admin/articles/[translationId]/preview/page.tsx");
  const adminDetail = await source("src/app/admin/articles/[translationId]/page.tsx");
  const publicPage = await source("src/app/research/[slug]/page.tsx");
  const template = await source("src/components/research-article-template.tsx");
  assert.match(preview, /getCurrentAdmin/);
  assert.match(preview, /getAdminArticle/);
  assert.match(preview, /robots: \{ index: false, follow: false \}/);
  assert.match(preview, /expectedPublicUrl/);
  assert.match(preview, /SEO TITLE/);
  assert.match(preview, /SEARCH DESCRIPTION/);
  assert.match(preview, /<ResearchArticleTemplate/);
  assert.match(adminDetail, /\/preview/);
  assert.match(publicPage, /<ResearchArticleTemplate article=\{article\} locale=\{locale\}/);
  assert.match(template, /<RichTextRenderer document=\{article\.body\}/);
  assert.match(template, /contentEnglish/);
});

test("Article revision comparison is private and restore appends a new draft revision", async () => {
  const service = await source("src/modules/content/article-service.ts");
  const restoreRoute = await source("src/app/api/admin/articles/[translationId]/restore/route.ts");
  const comparePage = await source("src/app/admin/articles/[translationId]/revisions/[revisionNumber]/page.tsx");
  const restoreButton = await source("src/modules/content/revision-restore-button.tsx");
  const detail = await source("src/app/admin/articles/[translationId]/page.tsx");

  assert.match(service, /getAdminArticleRevision[\s\S]*requireAdminPermission\("articles", "readPrivate"\)/);
  assert.match(service, /restoreArticleRevision[\s\S]*requireAdminPermission\("articles", "update"\)/);
  assert.match(service, /current\.status !== "DRAFT"/);
  assert.match(service, /assertAuthorAccess\(actor, current\.authorId\)/);
  assert.match(service, /articleRevisionSnapshotSchema\.safeParse/);
  assert.match(service, /writeRevision\(tx, translationId, actor\.id, restoredSnapshot\)/);
  assert.match(service, /ARTICLE_DRAFT_RESTORED/);
  assert.match(restoreRoute, /restoreArticleRevision/);
  assert.match(comparePage, /robots: \{ index: false, follow: false \}/);
  assert.match(comparePage, /getAdminArticleRevision/);
  assert.match(comparePage, /RichTextRenderer/);
  assert.match(restoreButton, /RESTORE REVISION/);
  assert.match(restoreButton, /\/restore/);
  assert.match(detail, /\/revisions\//);
});

test("Opportunity Update revision comparison is private and restore appends a new draft revision", async () => {
  const service = await source("src/modules/content/project-service.ts");
  const restoreRoute = await source("src/app/api/admin/project-updates/[translationId]/restore/route.ts");
  const comparePage = await source("src/app/admin/project-updates/[translationId]/revisions/[revisionNumber]/page.tsx");
  const restoreButton = await source("src/modules/content/revision-restore-button.tsx");
  const detail = await source("src/app/admin/project-updates/[translationId]/page.tsx");

  assert.match(service, /getAdminProjectUpdateRevision[\s\S]*requireAdminPermission\("projects", "readPrivate"\)/);
  assert.match(service, /restoreProjectUpdateRevision[\s\S]*requireAdminPermission\("projects", "update"\)/);
  assert.match(service, /current\.status !== "DRAFT"/);
  assert.match(service, /assertAuthorAccess\(actor, current\.authorId\)/);
  assert.match(service, /assertProjectParentAccess\(tx, parentTranslation\.id, actor\)/);
  assert.match(service, /projectUpdateRevisionSnapshotSchema\.safeParse/);
  assert.match(service, /writeProjectUpdateRevision\([\s\S]*projectUpdateSnapshot\(snapshot\.data\)/);
  assert.match(service, /PROJECT_UPDATE_DRAFT_RESTORED/);
  assert.match(restoreRoute, /restoreProjectUpdateRevision/);
  assert.match(comparePage, /robots: \{ index: false, follow: false \}/);
  assert.match(comparePage, /getAdminProjectUpdateRevision/);
  assert.match(comparePage, /RichTextRenderer/);
  assert.match(restoreButton, /RESTORE REVISION/);
  assert.match(restoreButton, /\/restore/);
  assert.match(detail, /\/revisions\//);
});


test("OWNER operations inbox separates independent review from approved publication", async () => {
  const overview = await source("src/modules/identity/admin-overview-service.ts");
  const dashboard = await source("src/app/admin/page.tsx");

  assert.match(overview, /if \(actor\.role === "OWNER"\)/);
  assert.match(overview, /status: "IN_REVIEW" as const, authorId: \{ not: actor\.id \}/);
  assert.match(overview, /status: "APPROVED" as const,[\s\S]*reviewerId: \{ not: null \}/);
  assert.match(overview, /approvedAt: \{ not: null \}/);
  assert.match(overview, /Oldest submissions first/);
  assert.match(overview, /INBOX_ITEM_LIMIT = 8/);
  assert.match(dashboard, /activeQueues\.map/);
  assert.match(dashboard, /aria-labelledby="admin-work-queue-title"/);
  assert.match(dashboard, /ADMIN_INBOX_STATUS_LABELS/);
});

test("non-OWNER operations queues stay author-scoped and hide Alpha Plus Calls", async () => {
  const overview = await source("src/modules/identity/admin-overview-service.ts");
  assert.match(overview, /const draftWhere = \{ status: "DRAFT" as const, authorId: actor\.id \}/);
  assert.match(overview, /const waitingStatuses: Array<"IN_REVIEW" \| "APPROVED"> = \["IN_REVIEW", "APPROVED"\]/);
  assert.match(overview, /const waitingWhere = \{ status: \{ in: waitingStatuses \}, authorId: actor\.id \}/);
  assert.match(overview, /visibility: "PUBLIC" as const/);
  assert.match(overview, /publicDraftWhere/);
  assert.match(overview, /publicWaitingWhere/);
});


test("Admin inbox shows age and scoped recent activity without widening private Call visibility", async () => {
  const overview = await source("src/modules/identity/admin-overview-service.ts");
  const dashboard = await source("src/app/admin/page.tsx");

  assert.match(overview, /ageDays: number/);
  assert.match(overview, /Math\.floor\(\(Date\.now\(\) - activityAt\.getTime\(\)\) \/ 86_400_000\)/);
  assert.match(overview, /key: "recent-activity"/);
  assert.match(overview, /Recent workspace activity/);
  assert.match(overview, /Only content authored by your account is included/);
  assert.match(overview, /where: callScope/);
  assert.match(overview, /const callScope = actor\.role === "OWNER"[\s\S]*visibility: "PUBLIC" as const/);
  assert.match(dashboard, /item\.ageDays >= 7/);
  assert.match(dashboard, /Needs attention/);
  assert.match(overview, /Recent workspace activity/);
  assert.match(dashboard, /activeQueues\.map/);
});


test("Admin content directories support validated server-side sorting and OWNER-only author filters", async () => {
  const shared = await source("src/lib/admin-list-query.ts");
  const contracts = await source("src/modules/content/contracts.ts");
  const projectContracts = await source("src/modules/content/project-contracts.ts");
  const callContracts = await source("src/modules/content/call-contracts.ts");
  const authorOptions = await source("src/modules/content/admin-list-options-service.ts");
  const articleService = await source("src/modules/content/article-service.ts");
  const projectService = await source("src/modules/content/project-service.ts");
  const callService = await source("src/modules/content/call-service.ts");

  assert.match(shared, /ADMIN_CONTENT_SORTS = \[[\s\S]*"updated-desc"[\s\S]*"updated-asc"[\s\S]*"title-asc"[\s\S]*"title-desc"/);
  for (const schema of [contracts, projectContracts, callContracts]) {
    assert.match(schema, /authorId: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(128\)\.optional\(\)/);
    assert.match(schema, /sort: z\.enum\(\["updated-desc", "updated-asc", "title-asc", "title-desc"\]\)\.default\("updated-desc"\)/);
  }
  assert.match(authorOptions, /requireAdminPermission\("articles", "readPrivate"\)/);
  assert.match(authorOptions, /if \(actor\.role !== "OWNER"\) return \[\]/);
  assert.match(authorOptions, /take: 200/);
  assert.match(authorOptions, /select: \{ id: true, displayName: true \}/);
  assert.doesNotMatch(authorOptions, /select: \{[^}]*email/);
  for (const service of [articleService, projectService, callService]) {
    assert.match(service, /query\.sort === "updated-asc"/);
    assert.match(service, /query\.sort === "title-asc"/);
    assert.match(service, /query\.sort === "title-desc"/);
    assert.match(service, /query\.authorId \? \{ authorId: query\.authorId \} : \{\}/);
  }
  assert.match(callService, /: \{ authorId: actor\.id, visibility: "PUBLIC" \}/);
});

test("Admin list facets retain query state and expose author filters only to OWNER", async () => {
  const pages = [
    ["src/app/admin/articles/page.tsx", "/admin/articles"],
    ["src/app/admin/projects/page.tsx", "/admin/projects"],
    ["src/app/admin/project-updates/page.tsx", "/admin/project-updates"],
    ["src/app/admin/calls/page.tsx", "/admin/calls"],
  ];
  for (const [path, basePath] of pages) {
    const page = await source(path);
    assert.match(page, /parseAdminQueryValue\(query\.sort, ADMIN_CONTENT_SORTS\)/, path);
    assert.match(page, /adminUser\.role === "OWNER" \? parseAdminIdentifierQuery\(query\.authorId\) : undefined/, path);
    assert.ok(page.includes("createAdminFilterQuery") && page.includes("authorId") && page.includes("sort"), path);
    assert.match(page, /ADMIN_CONTENT_SORT_OPTIONS/, path);
    assert.match(page, /adminUser\.role === "OWNER" \? \[\{ name: "authorId"/, path);
    assert.ok(page.includes(basePath), path);
  }
  const projects = await source("src/app/admin/projects/page.tsx");
  assert.ok(projects.includes("listAdminProjects({ page, pageSize, status, locale, q, authorId, sort })"));
  assert.match(projects, /projectPageHref/);
});

test("Opportunity and Call filters are server-backed and cannot expose private parent translations", async () => {
  const updatePage = await source("src/app/admin/project-updates/page.tsx");
  const callPage = await source("src/app/admin/calls/page.tsx");
  const projectService = await source("src/modules/content/project-service.ts");
  const callService = await source("src/modules/content/call-service.ts");
  assert.match(updatePage, /listAdminProjectUpdateOpportunities/);
  assert.match(updatePage, /name: "projectId", label: "Project"/);
  assert.ok(updatePage.includes("listAdminProjectUpdates({ page, pageSize: 20, status, locale, q, authorId, projectId, sort })"));
  assert.match(callPage, /listCallOpportunities/);
  assert.match(callPage, /name: "projectId", label: "Project"/);
  assert.ok(callPage.includes("listAdminCalls({ page, pageSize: 20, status, visibility, q, authorId, projectId, sort })"));
  assert.match(projectService, /const visibleParentTranslation = actor\.role === "OWNER"[\s\S]*status: "PUBLISHED" as const, publishedAt: \{ not: null \}[\s\S]*authorId: actor\.id/);
  assert.match(projectService, /where: visibleParentTranslation/);
  assert.match(projectService, /translations\.find\(\(translation\) => translation\.locale === row\.locale\)/);
  assert.match(callService, /where: \{\s*locale: "en",[\s\S]*status: "PUBLISHED",[\s\S]*publishedAt: \{ not: null \}/);
});

test("Admin list filter controls use semantic Light and Dark theme tokens", async () => {
  const filters = await source("src/components/admin-list-filters.tsx");
  const controls = await source("src/styles/controls.css");
  assert.match(filters, /form-control/);
  assert.match(controls, /background-color: var\(--field-background\)/);
  assert.match(filters, /text-\[var\(--accent-foreground\)\]/);
});


test("Admin navigation groups Content and OWNER controls while retaining route-aware links", async () => {
  const header = await source("src/components/admin-header.tsx");
  assert.match(header, /renderDesktopMenu/);
  assert.match(header, /aria-current=\{active \? "page" : undefined\}/);
  assert.doesNotMatch(header, /<summary[^>]*aria-label=/);
  assert.match(header, /admin-nav-menu__current/);
  assert.match(header, /<details className="admin-header__mobile-menu">/);
  assert.match(header, /<summary>\{messages\.navigation\.adminMenu\}<\/summary>/);
  assert.match(header, /role === "OWNER"/);
  assert.match(header, /messages\.navigation\.contentNavigation/);
});


test("Performance ledger is offered only through the private read-permission boundary", async () => {
  const header = await source("src/components/admin-header.tsx");
  const dashboard = await source("src/app/admin/page.tsx");
  const route = await source("src/app/admin/performance/page.tsx");
  assert.match(header, /hasAdminPermission\(role, "performance", "readPrivate"\)/);
  assert.match(header, /messages\.navigation\.performance/);
  assert.match(dashboard, /canReadPerformance/);
  assert.match(route, /notFound\(\)/);
  assert.match(route, /index: false, follow: false, noarchive: true/);
});

test("all revision pages bind the matching resource and translation to restore", async () => {
  for (const [resource, record] of [["articles", "article"], ["projects", "project"], ["project-updates", "update"]]) {
    const page = await source(`src/app/admin/${resource}/[translationId]/revisions/[revisionNumber]/page.tsx`);
    assert.ok(page.includes(`resource="${resource}"`));
    assert.ok(page.includes(`translationId={${record}.id}`));
    assert.ok(page.includes(`canRestore={${record}.status === "DRAFT"`));
    if (record === "update") assert.ok(page.includes("&& Boolean(update.project)"));
  }
});
