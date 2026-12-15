import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { hasAdminPermission } from "@/modules/identity/permissions";
import { getAdminPerformanceEvidenceRecord } from "@/modules/content/performance-admin-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Performance evidence details | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type PageProps = { params: Promise<{ performanceRecordId: string }> };

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved · internal",
  REVOKED: "Revoked",
};

const DIRECTION_LABELS: Record<string, string> = {
  LONG: "Long",
  SHORT: "Short",
};

function formatUtcDate(value: Date | null, locale: "en" | "fa"): string {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(value) + " UTC";
}

function safeExternalHref(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default async function AdminPerformanceEvidenceDetailPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  if (!hasAdminPermission(adminUser.role, "performance", "readPrivate")) notFound();

  const { performanceRecordId } = await params;
  const record = await getAdminPerformanceEvidenceRecord(performanceRecordId);
  if (!record) notFound();

  return (
    <main className="min-h-screen">
      <section className="container py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/admin/performance" className="text-xs text-[var(--accent)] hover:underline">
              {t("← PERFORMANCE RECORDS")}
            </Link>
            <p className="eyebrow mt-6">{t("PRIVATE EVIDENCE REVIEW")}</p>
            <h1 className="section-title mt-2">{record.instrument}</h1>
            <p className="muted mt-2 text-sm">
              {t(DIRECTION_LABELS[record.direction] ?? record.direction)} · {t(record.timeframe)} · {t(STATUS_LABELS[record.status] ?? record.status)}
            </p>
          </div>
          <div className="admin-performance__detail-notice">
            {t("Metadata and provenance only. Raw observation payloads, revision snapshots and financial results are not displayed here.")}
          </div>
        </div>

        <section className="panel p-5 md:p-6" aria-labelledby="performance-record-metadata-title">
          <h2 id="performance-record-metadata-title" className="text-sm font-semibold">{t("Record metadata")}</h2>
          <dl className="admin-performance__detail-grid mt-5">
            <div><dt>{t("Opened")}</dt><dd>{formatUtcDate(record.openedAt, adminLocale)}</dd></div>
            <div><dt>{t("Closed")}</dt><dd>{formatUtcDate(record.closedAt, adminLocale)}</dd></div>
            <div><dt>{t("Methodology version")}</dt><dd>{record.methodologyVersion}</dd></div>
            <div><dt>{t("Created by")}</dt><dd>{record.createdBy.displayName}</dd></div>
            <div><dt>{t("Reviewer")}</dt><dd>{record.reviewer?.displayName ?? t("Not assigned")}</dd></div>
            <div><dt>{t("Created")}</dt><dd>{formatUtcDate(record.createdAt, adminLocale)}</dd></div>
            <div><dt>{t("Last updated")}</dt><dd>{formatUtcDate(record.updatedAt, adminLocale)}</dd></div>
          </dl>
        </section>

        <div className="mt-6 grid gap-6">
          <section className="panel p-5 md:p-6" aria-labelledby="performance-source-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{t("REGISTERED REFERENCES")}</p>
                <h2 id="performance-source-title" className="mt-2 text-sm font-semibold">{t("Linked sources")}</h2>
              </div>
              <span className="muted text-xs">{record.sources.length} {t("source link(s)")}</span>
            </div>
            {record.sources.length === 0 ? (
              <p className="muted mt-5 text-sm">{t("No source references are linked to this record.")}</p>
            ) : (
              <ul className="mt-5 divide-y divide-[var(--line)]">
                {record.sources.map(({ sourceReference }) => {
                  const href = safeExternalHref(sourceReference.canonicalUrl);
                  return (
                    <li key={sourceReference.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="break-words text-sm font-medium text-[var(--accent)] hover:underline">
                              {sourceReference.title}
                            </a>
                          ) : (
                            <p className="break-words text-sm font-medium">{sourceReference.title}</p>
                          )}
                          <p className="muted mt-1 text-xs">{sourceReference.publisher ?? t("Publisher not recorded")}</p>
                          <p className="muted mt-1 break-all text-[10px]">{sourceReference.canonicalUrl}</p>
                        </div>
                        <p className="muted text-[10px]">
                          {t("Retrieved")} {formatUtcDate(sourceReference.retrievedAt, adminLocale)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="panel p-5 md:p-6" aria-labelledby="performance-observations-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{t("CAPTURED SOURCE SNAPSHOTS")}</p>
                <h2 id="performance-observations-title" className="mt-2 text-sm font-semibold">{t("Observation provenance")}</h2>
              </div>
              <span className="muted text-xs">{record.observations.length} {t("observation(s)")}</span>
            </div>
            {record.observations.length === 0 ? (
              <p className="muted mt-5 text-sm">{t("No source observations are attached to this record.")}</p>
            ) : (
              <ol className="mt-5 space-y-4">
                {record.observations.map((observation) => (
                  <li key={observation.id} className="rounded-xl border border-[var(--line)] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{observation.sourceSystem}</p>
                        <p className="muted mt-1 break-all text-xs">{t("External reference")}: {observation.externalReference}</p>
                      </div>
                      <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px]">
                        {t("Payload schema")} v{observation.payloadSchemaVersion}
                      </span>
                    </div>
                    <dl className="admin-performance__detail-grid mt-4">
                      <div><dt>{t("Observed")}</dt><dd>{formatUtcDate(observation.observedAt, adminLocale)}</dd></div>
                      <div><dt>{t("Captured")}</dt><dd>{formatUtcDate(observation.createdAt, adminLocale)}</dd></div>
                    </dl>
                    <div className="mt-4 border-t border-[var(--line)] pt-3">
                      <p className="muted text-[10px]">{t("IMMUTABLE PAYLOAD SHA-256")}</p>
                      <code className="mt-2 block break-all text-[10px] leading-5">{observation.payloadSha256}</code>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="panel p-5 md:p-6" aria-labelledby="performance-revisions-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{t("APPEND-ONLY HISTORY")}</p>
                <h2 id="performance-revisions-title" className="mt-2 text-sm font-semibold">{t("Revision metadata")}</h2>
              </div>
              <span className="muted text-xs">{record.revisions.length} {t("revision(s)")}</span>
            </div>
            {record.revisions.length === 0 ? (
              <p className="muted mt-5 text-sm">{t("No revision metadata has been recorded.")}</p>
            ) : (
              <ol className="mt-5 divide-y divide-[var(--line)]">
                {record.revisions.map((revision) => (
                  <li key={revision.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold">{t("Revision")} {revision.revisionNumber}</p>
                      <p className="muted mt-1 text-xs">{t("Schema")} v{revision.schemaVersion} · {revision.editor.displayName}</p>
                    </div>
                    <time className="muted text-xs" dateTime={revision.createdAt.toISOString()}>
                      {formatUtcDate(revision.createdAt, adminLocale)}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
