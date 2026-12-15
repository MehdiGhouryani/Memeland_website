import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { AdminPagination } from "@/components/admin-pagination";
import { getCurrentAdmin } from "@/lib/admin-session";
import { createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery } from "@/lib/admin-list-query";
import { listAdminUsers } from "@/modules/identity/admin-team-service";
import { AdminTeamManager } from "@/modules/identity/admin-team-manager";
import { ADMIN_ROLES } from "@/modules/identity/permissions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin team | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    role?: string | string[];
    status?: string | string[];
  }>;
};

const roleOptions = [
  { value: "OWNER", label: "OWNER" },
  { value: "EDITOR", label: "EDITOR" },
  { value: "ANALYST", label: "ANALYST" },
] as const;

const statusOptions = [
  { value: "ACTIVE", label: "Active" },
  { value: "DISABLED", label: "Deactivated" },
] as const;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[0-9]{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export default async function AdminTeamPage({ searchParams }: PageProps) {
  const actor = await getCurrentAdmin();
  if (!actor) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (actor.role !== "OWNER") notFound();

  const query = await searchParams;
  const page = parsePage(query.page);
  const q = parseAdminSearchQuery(query.q);
  const role = parseAdminQueryValue(query.role, ADMIN_ROLES);
  const status = parseAdminQueryValue(query.status, ["ACTIVE", "DISABLED"] as const);
  const filterQuery = createAdminFilterQuery({ q, role, status });
  const result = await listAdminUsers({ page, pageSize: 20, q, role, status });

  return (
    <main className="min-h-screen">
      <section className="container max-w-6xl py-14">
        <div className="mb-10">
          <p className="eyebrow mb-3">{t("OWNER-ONLY · ACCESS GOVERNANCE")}</p>
          <h1 className="section-title">{t("Admin team")}</h1>
          <p className="muted mt-3 max-w-3xl text-sm leading-7">
            {t("Create team accounts, assign OWNER / EDITOR / ANALYST roles, deactivate accounts and inspect or revoke sessions. Every account and session change is recorded in the audit log.")}
          </p>
        </div>
        <AdminListFilters
          action="/admin/team"
          ariaLabel="Admin team filters"
          search={{ label: "Search", value: q, placeholder: "Name or email address" }}
          fields={[
            { name: "role", label: "Role", value: role, options: roleOptions },
            { name: "status", label: "Account status", value: status, options: statusOptions },
          ]}
        />
        <AdminTeamManager
          admins={result.items}
          currentAdminId={actor.id}
          totalCount={result.totalCount}
          pagination={
            <AdminPagination
              page={result.page}
              hasMore={result.hasMore}
              basePath="/admin/team"
              label="Admin team pagination"
              query={filterQuery}
            />
          }
        />
      </section>
    </main>
  );
}
