import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import ts from "typescript";
import { pathToFileURL } from "node:url";

const sourcePath = new URL(
  "../src/modules/identity/permissions.ts",
  import.meta.url,
);

async function loadPolicy() {
  const source = await readFile(sourcePath, "utf8");
  const temporaryPath = new URL(
    `./.admin-permissions-${randomUUID()}.mjs`,
    import.meta.url,
  );
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  await writeFile(temporaryPath, transpiled, { flag: "wx" });
  return {
    policy: await import(pathToFileURL(temporaryPath.pathname).href),
    cleanup: () => unlink(temporaryPath).catch(() => undefined),
  };
}

test("OWNER has the complete configured permission set", async () => {
  const { policy, cleanup } = await loadPolicy();
  try {
    for (const resource of policy.ADMIN_RESOURCES) {
      for (const action of policy.ADMIN_ACTIONS) {
        const ownerHasPermission = policy.hasAdminPermission("OWNER", resource, action);
        const permitted = {
          articles: ["readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive"],
          projects: ["readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive"],
          calls: ["readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive"],
          performance: ["readPrivate", "create", "update", "submitForReview", "approve", "publish", "revoke"],
          admins: ["create", "read", "updateRole", "deactivate", "listSessions", "revokeSessions"],
          members: ["create", "read", "revoke"],
          audit: ["read"],
          settings: ["read", "update"],
        };
        assert.equal(
          ownerHasPermission,
          permitted[resource].includes(action),
          `OWNER ${resource}.${action}`,
        );
      }
    }
  } finally {
    await cleanup();
  }
});

test("EDITOR can draft and submit editorial content but cannot approve, publish or manage access", async () => {
  const { policy, cleanup } = await loadPolicy();
  try {
    for (const resource of ["articles", "projects", "calls"]) {
      for (const action of ["readPrivate", "create", "update", "submitForReview"]) {
        assert.equal(policy.hasAdminPermission("EDITOR", resource, action), true);
      }
      for (const action of ["requestChanges", "approve", "publish", "archive", "revoke"]) {
        assert.equal(policy.hasAdminPermission("EDITOR", resource, action), false);
      }
    }

    for (const resource of ["performance", "admins", "members", "audit", "settings"]) {
      for (const action of policy.ADMIN_ACTIONS) {
        assert.equal(policy.hasAdminPermission("EDITOR", resource, action), false);
      }
    }
  } finally {
    await cleanup();
  }
});

test("ANALYST can prepare research and performance records but cannot approve or publish them", async () => {
  const { policy, cleanup } = await loadPolicy();
  try {
    for (const resource of ["articles", "projects", "calls", "performance"]) {
      for (const action of ["readPrivate", "create", "update", "submitForReview"]) {
        assert.equal(policy.hasAdminPermission("ANALYST", resource, action), true);
      }
      for (const action of ["requestChanges", "approve", "publish", "archive", "revoke"]) {
        assert.equal(policy.hasAdminPermission("ANALYST", resource, action), false);
      }
    }

    for (const resource of ["admins", "members", "audit", "settings"]) {
      for (const action of policy.ADMIN_ACTIONS) {
        assert.equal(policy.hasAdminPermission("ANALYST", resource, action), false);
      }
    }
  } finally {
    await cleanup();
  }
});

test("unknown roles, prototype keys, resources and actions are denied", async () => {
  const { policy, cleanup } = await loadPolicy();
  try {
    for (const role of [null, undefined, "", "owner", "__proto__", "toString"]) {
      assert.equal(policy.hasAdminPermission(role, "articles", "readPrivate"), false);
    }
    for (const resource of [null, undefined, "__proto__", "toString", "users"]) {
      assert.equal(policy.hasAdminPermission("OWNER", resource, "read"), false);
    }
    for (const action of [null, undefined, "__proto__", "constructor", "deleteEverything"]) {
      assert.equal(policy.hasAdminPermission("OWNER", "admins", action), false);
    }
  } finally {
    await cleanup();
  }
});

test("the server guard throws a non-sensitive 403 for denied actions", async () => {
  const { policy, cleanup } = await loadPolicy();
  try {
    assert.doesNotThrow(() =>
      policy.assertAdminPermission("OWNER", "articles", "publish"),
    );
    assert.throws(
      () => policy.assertAdminPermission("EDITOR", "articles", "publish"),
      (error) =>
        error instanceof policy.AdminAuthorizationError &&
        error.statusCode === 403 &&
        error.message === "You are not allowed to perform this operation.",
    );
  } finally {
    await cleanup();
  }
});

test("policy explicitly remains a coarse-grained gate, not a workflow/object ownership check", async () => {
  const { cleanup } = await loadPolicy();
  try {
    assert.match(
      (await readFile(sourcePath, "utf8")),
      /Object ownership and workflow-state checks remain separate/,
    );
    assert.match(
      (await readFile(sourcePath, "utf8")),
      /after verifying the current session and reloading the active role/,
    );
  } finally {
    await cleanup();
  }
});
