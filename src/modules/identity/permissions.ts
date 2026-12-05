export const ADMIN_ROLES = ["OWNER", "EDITOR", "ANALYST"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_RESOURCES = [
  "articles",
  "projects",
  "calls",
  "performance",
  "admins",
  "members",
  "audit",
  "settings",
] as const;

export type AdminResource = (typeof ADMIN_RESOURCES)[number];

export const ADMIN_ACTIONS = [
  "readPrivate",
  "create",
  "update",
  "submitForReview",
  "requestChanges",
  "approve",
  "publish",
  "archive",
  "revoke",
  "deactivate",
  "updateRole",
  "listSessions",
  "revokeSessions",
  "read",
] as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[number];

type RolePolicy = Partial<Record<AdminResource, readonly AdminAction[]>>;

const ownerPermissions = Object.freeze({
  articles: Object.freeze([
    "readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive",
  ]),
  projects: Object.freeze([
    "readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive",
  ]),
  calls: Object.freeze([
    "readPrivate", "create", "update", "submitForReview", "requestChanges", "approve", "publish", "archive",
  ]),
  performance: Object.freeze([
    "readPrivate", "create", "update", "submitForReview", "approve", "publish", "revoke",
  ]),
  admins: Object.freeze([
    "create", "read", "updateRole", "deactivate", "listSessions", "revokeSessions",
  ]),
  members: Object.freeze(["create", "read", "revoke"]),
  audit: Object.freeze(["read"]),
  settings: Object.freeze(["read", "update"]),
} satisfies RolePolicy);

const editorPermissions = Object.freeze({
  articles: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
  projects: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
  calls: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
} satisfies RolePolicy);

const analystPermissions = Object.freeze({
  articles: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
  projects: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
  calls: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
  performance: Object.freeze(["readPrivate", "create", "update", "submitForReview"]),
} satisfies RolePolicy);

const ROLE_POLICIES: Readonly<Record<AdminRole, RolePolicy>> = Object.freeze({
  OWNER: ownerPermissions,
  EDITOR: editorPermissions,
  ANALYST: analystPermissions,
});

function isKnownRole(role: unknown): role is AdminRole {
  return typeof role === "string" && Object.hasOwn(ROLE_POLICIES, role);
}

function isKnownResource(resource: unknown): resource is AdminResource {
  return typeof resource === "string" &&
    (ADMIN_RESOURCES as readonly string[]).includes(resource);
}

function isKnownAction(action: unknown): action is AdminAction {
  return typeof action === "string" &&
    (ADMIN_ACTIONS as readonly string[]).includes(action);
}

/**
 * Checks one coarse-grained role permission. Unknown roles, resources and actions
 * always fail closed. Object ownership and workflow-state checks remain separate.
 */
export function hasAdminPermission(
  role: unknown,
  resource: unknown,
  action: unknown,
): boolean {
  if (
    !isKnownRole(role) ||
    !isKnownResource(resource) ||
    !isKnownAction(action)
  ) {
    return false;
  }

  const allowedActions = ROLE_POLICIES[role][resource];
  return Array.isArray(allowedActions) && allowedActions.includes(action);
}

export class AdminAuthorizationError extends Error {
  readonly statusCode = 403;

  constructor() {
    super("You are not allowed to perform this operation.");
    this.name = "AdminAuthorizationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Server-side guard for Route Handlers, Server Actions and DAL operations.
 * Call only after verifying the current session and reloading the active role.
 */
export function assertAdminPermission(
  role: unknown,
  resource: AdminResource,
  action: AdminAction,
): asserts role is AdminRole {
  if (!hasAdminPermission(role, resource, action)) {
    throw new AdminAuthorizationError();
  }
}
