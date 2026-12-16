import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminSourceReferences } from "@/modules/content/source-reference-service";
import { SourceReferenceForm } from "./source-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Source library | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type PageProps = { searchParams: Promise<{ page?: string; q?: string }> };

function parsePage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

function sourcePageHref(page: number, q: string) {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set("q", q);
  return `/admin/sources?${params.toString()}`;
}

export default async function AdminSourcesPage({ searchParams }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const params = await searchParams;
  const page = parsePage(params.page);
  const q = params.q?.trim() ?? "";
  const sources = await listAdminSourceReferences({ page, pageSize: 50, ...(q ? { q } : {}) });

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("EVIDENCE LIBRARY")}</p>
            <h1 className="section-title">{t("Sources")}</h1>
            <p className="muted mt-3 max-w-xl text-sm leading-7">{t("Register primary documents and credible publications once, then attach them to research drafts. Search titles, publishers and canonical links, and inspect where each reference is used.")}</p>
          </div>
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">{t("← Articles")}</Link>
        </div>

        <div className="mb-12">
          <h2 className="mb-4 text-lg">{t("Add a source")}</h2>
          <SourceReferenceForm />
        </div>

        <section className="mb-7">
          <form action="/admin/sources" method="get" className="panel flex flex-wrap items-end gap-3 p-5">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="source-search" className="eyebrow block">{t("SEARCH SOURCES")}</label>
              <input
                id="source-search"
                name="q"
                type="search"
                minLength={2}
                maxLength={100}
                defaultValue={q}
                placeholder={t("Title, publisher or URL")}
                className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
              />
            </div>
            <button type="submit" className="rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)]">{t("SEARCH")}</button>
            {q ? <Link href="/admin/sources" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("CLEAR")}</Link> : null}
          </form>
        </section>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg">{t("Registered references")}</h2>
          <p className="muted text-xs">{t("Page")} {page} · {sources.items.length} {t("sources shown")}{q ? ` · “${q}”` : ""}</p>
        </div>
        {sources.items.length === 0 ? (
          <div className="panel p-6">
            <p className="muted text-sm">{t(q ? "No sources match this search." : page === 1 ? "No sources have been registered." : "No references are available on this page.")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sources.items.map((source) => (
              <article key={source.id} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">{source.title}</a>
                    <div className="muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {source.publisher ? <span>{source.publisher}</span> : null}
                      {source.publishedAt ? <time dateTime={source.publishedAt}>{new Date(source.publishedAt).toLocaleDateString(adminLocale === "fa" ? "fa-IR" : "en")}</time> : null}
                      <span>{t("Added by")} {source.addedBy?.displayName ?? t("Former admin")}</span>
                    </div>
                    <p className="muted mt-2 break-all text-[10px]">{source.canonicalUrl}</p>
                  </div>
                  <Link href={`/admin/sources/${source.id}`} className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[10px] font-semibold hover:border-[var(--accent)]">{t("VIEW USAGE ↗")}</Link>
                </div>
                <div className="muted mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] pt-3 text-xs" aria-label={t("Visible source usage counts")}>
                  <span>{source.usage.articles} {t("Articles")}</span>
                  <span>{source.usage.opportunities} {t("Projects")}</span>
                  <span>{source.usage.updates} {t("Updates")}</span>
                  <span>{source.usage.calls} {t("Calls")}</span>
                  {adminUser.role !== "EDITOR" ? <span>{source.usage.performance} {t("Performance")}</span> : null}
                  <strong className="text-[var(--text)]">{source.usage.total} {t("visible links")}</strong>
                </div>
              </article>
            ))}
          </div>
        )}
        {(page > 1 || sources.hasMore) ? (
          <nav className="mt-8 flex items-center justify-between gap-4" aria-label={t("Source library pagination")}>
            {page > 1
              ? <Link href={sourcePageHref(page - 1, q)} rel="prev" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("← Previous")}</Link>
              : <span />}
            <span className="muted text-xs">{t("Page")} {page}</span>
            {sources.hasMore
              ? <Link href={sourcePageHref(page + 1, q)} rel="next" className="rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold">{t("Next →")}</Link>
              : <span />}
          </nav>
        ) : null}
      </section>
    </main>
  );
}
