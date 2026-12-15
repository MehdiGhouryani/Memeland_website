"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

export type SourceField = "canonicalUrl" | "title" | "publisher" | "publishedAt" | "_form";
export type SourceFieldErrors = Partial<Record<SourceField, string[]>>;

const sourceFields = new Set<string>(["canonicalUrl", "title", "publisher", "publishedAt"]);

export function sourceValidationErrors(value: unknown): SourceFieldErrors {
  if (!value || typeof value !== "object" || !("issues" in value) || !Array.isArray(value.issues)) return {};
  const errors: SourceFieldErrors = {};
  for (const issue of value.issues) {
    if (!issue || typeof issue !== "object" || !("message" in issue) || typeof issue.message !== "string") continue;
    const path = "path" in issue && Array.isArray(issue.path) ? issue.path : [];
    const candidate = path[0];
    const field: SourceField = typeof candidate === "string" && sourceFields.has(candidate)
      ? candidate as SourceField
      : "_form";
    (errors[field] ??= []).push(issue.message);
  }
  return errors;
}

export function sourceErrorId(field: SourceField) {
  return `source-error-${field}`;
}

export function sourceValidationProps(field: SourceField, errors: SourceFieldErrors) {
  return errors[field]?.length
    ? { "aria-invalid": true as const, "aria-describedby": sourceErrorId(field) }
    : {};
}

export function SourceFieldError({ field, errors }: { field: SourceField; errors: SourceFieldErrors }) {
  const { t } = useAdminTranslator();
  const messages = errors[field];
  if (!messages?.length) return null;
  return <p id={sourceErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.map(t).join(" ")}</p>;
}
