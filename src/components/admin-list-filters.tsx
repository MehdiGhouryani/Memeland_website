import Link from "next/link";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";

export type AdminListFilterField = {
  name: string;
  label: string;
  value?: string;
  options: readonly { value: string; label: string }[];
};

export async function AdminListFilters({
  action,
  ariaLabel,
  fields,
  search,
}: {
  action: string;
  ariaLabel: string;
  fields: readonly AdminListFilterField[];
  search?: { label: string; value?: string; placeholder?: string };
}) {
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  return (
    <form
      method="get"
      action={action}
      aria-label={t(ariaLabel)}
      className="panel mb-8 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] lg:items-end"
    >
      {search ? (
        <label className="grid gap-2 text-xs">
          <span className="muted">{t(search.label)}</span>
          <input
            type="search"
            name="q"
            minLength={2}
            maxLength={100}
            defaultValue={search.value ?? ""}
            placeholder={t(search.placeholder ?? "Search")}
            className="min-h-11 w-full rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]"
          />
        </label>
      ) : null}
      {fields.map((field) => (
        <label key={field.name} className="grid gap-2 text-xs">
          <span className="muted">{t(field.label)}</span>
          <select
            name={field.name}
            defaultValue={field.value ?? ""}
            className="min-h-11 w-full rounded-xl border border-[var(--line-strong)] form-control px-3 text-sm text-[var(--text)]"
          >
            <option value="">{t("All")}</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>{t(option.label)}</option>
            ))}
          </select>
        </label>
      ))}
      <div className="flex items-center gap-3 lg:justify-end">
        <button
          type="submit"
          className="min-h-11 flex-1 rounded-full action-primary px-5 text-xs font-bold text-[var(--accent-foreground)]"
        >
          {t("Apply filters")}
        </button>
        <Link href={action} className="text-xs text-[var(--muted)] hover:text-[var(--text)]">
          {t("Clear")}
        </Link>
      </div>
    </form>
  );
}
