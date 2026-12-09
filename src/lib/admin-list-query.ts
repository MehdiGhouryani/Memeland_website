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
