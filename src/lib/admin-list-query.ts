export const ADMIN_CONTENT_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "IN_REVIEW", label: "In review" },
  { value: "APPROVED", label: "Approved" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

export const ADMIN_CONTENT_LOCALE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "fa", label: "Persian" },
] as const;

export const ADMIN_CALL_VISIBILITY_OPTIONS = [
  { value: "PUBLIC", label: "Public" },
  { value: "ALPHA_PLUS", label: "Alpha Plus" },
] as const;

export const ADMIN_PUBLIC_CALL_VISIBILITY_OPTIONS = [
  { value: "PUBLIC", label: "Public" },
] as const;

export const ADMIN_CONTENT_STATUSES = [
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "ARCHIVED",
] as const;

export const ADMIN_CONTENT_LOCALES = ["en", "fa"] as const;
export const ADMIN_CALL_VISIBILITIES = ["PUBLIC", "ALPHA_PLUS"] as const;
export const ADMIN_PUBLIC_CALL_VISIBILITIES = ["PUBLIC"] as const;

export function parseAdminQueryValue<const T extends readonly string[]>(
  value: string | string[] | undefined,
  allowed: T,
): T[number] | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && (allowed as readonly string[]).includes(candidate)
    ? candidate as T[number]
    : undefined;
}

export function createAdminFilterQuery(
  filters: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

export function parseAdminSearchQuery(
  value: string | string[] | undefined,
): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) return undefined;
  const normalized = candidate.trim();
  return normalized.length >= 2 && normalized.length <= 100
    ? normalized
    : undefined;
}


export const ADMIN_CONTENT_SORTS = [
  "updated-desc",
  "updated-asc",
  "title-asc",
  "title-desc",
] as const;

export const ADMIN_CONTENT_SORT_OPTIONS = [
  { value: "updated-desc", label: "Recently updated" },
  { value: "updated-asc", label: "Least recently updated" },
  { value: "title-asc", label: "Title A–Z" },
  { value: "title-desc", label: "Title Z–A" },
] as const;

export function parseAdminIdentifierQuery(
  value: string | string[] | undefined,
): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) return undefined;
  const normalized = candidate.trim();
  return normalized.length >= 1 &&
    normalized.length <= 128 &&
    /^[A-Za-z0-9_-]+$/.test(normalized)
    ? normalized
    : undefined;
}
