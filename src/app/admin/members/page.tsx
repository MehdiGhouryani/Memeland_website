import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { AdminListFilters } from "@/components/admin-list-filters";
import { AdminPagination } from "@/components/admin-pagination";
import { createAdminFilterQuery, parseAdminQueryValue, parseAdminSearchQuery } from "@/lib/admin-list-query";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listMemberAccounts } from "@/modules/identity/member-service";
import { MemberManager } from "@/modules/identity/member-manager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Members & VIP | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
    status?: string | string[];
    alphaPlus?: string | string[];
  }>;
};

const MEMBER_ACCOUNT_STATUSES = ["ACTIVE", "DISABLED"] as const;
const MEMBER_ALPHA_PLUS_STATUSES = ["ACTIVE", "INACTIVE"] as const;

const MEMBER_ACCOUNT_STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "DISABLED", label: "Disabled" },
] as const;

const MEMBER_ALPHA_PLUS_OPTIONS = [
  { value: "ACTIVE", label: "Alpha Plus active" },
  { value: "INACTIVE", label: "No active Alpha Plus" },
] as const;

function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[0-9]{1,5}$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 10_000) : 1;
}

export default async function AdminMembersPage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (adminUser.role !== "OWNER") notFound();

  const query = await searchParams;
  const page = parsePage(query.page);
  const q = parseAdminSearchQuery(query.q);
  const status = parseAdminQueryValue(query.status, MEMBER_ACCOUNT_STATUSES);
  const alphaPlus = parseAdminQueryValue(query.alphaPlus, MEMBER_ALPHA_PLUS_STATUSES);
  const filterQuery = createAdminFilterQuery({ q, status, alphaPlus });
  const result = await listMemberAccounts({ page, pageSize: 20, q, status, alphaPlus });
  return (
    <main className="min-h-screen">
      <section className="container max-w-5xl py-14">
        <p className="eyebrow mb-3">{t("OWNER-ONLY ACCESS CONTROL")}</p>
        <h1 className="section-title">{t("Members & Alpha Plus")}</h1>
        <p className="muted mb-8 mt-3 max-w-2xl text-sm leading-7">
          {t("Create approved member accounts, grant or revoke Alpha Plus, and optionally set an expiry. Members cannot self-register or assign their own access.")}
        </p>
        <MemberManager
          members={result.items}
          totalCount={result.totalCount}
          directoryFilters={
            <AdminListFilters
              action="/admin/members"
              ariaLabel="Member directory filters"
              search={{ label: "Search", value: q, placeholder: locale === "fa" ? "نام، ایمیل یا شناسه تلگرام" : "Name, email or Telegram ID" }}
              fields={[
                { name: "status", label: "Account status", value: status, options: MEMBER_ACCOUNT_STATUS_OPTIONS },
                { name: "alphaPlus", label: "Alpha Plus access", value: alphaPlus, options: MEMBER_ALPHA_PLUS_OPTIONS },
              ]}
            />
          }
          directoryPagination={
            <AdminPagination
              page={result.page}
              hasMore={result.hasMore}
              basePath="/admin/members"
              label="Member directory pagination"
              query={filterQuery}
            />
          }
        />
      </section>
    </main>
  );
}
