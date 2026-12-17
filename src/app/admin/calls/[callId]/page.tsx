import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminCall } from "@/modules/content/call-service";
import { CallEventEditor } from "@/modules/content/call-editor";
import { CallWorkflowActions } from "@/modules/content/call-workflow-actions";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Call review | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ callId: string }> };

function formatUtcDate(value: string, locale: "en" | "fa"): string {
  return `${new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value))} UTC`;
}

export default async function AdminCallDetailPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { callId } = await params;
  let call;
  try {
    call = await getAdminCall(callId);
  } catch {
    notFound();
  }
  const canEdit = call.status === "DRAFT" &&
    (adminUser.role === "OWNER" || adminUser.id === call.author.id);
  const canAppendEvent = call.status === "PUBLISHED" &&
    (adminUser.role === "OWNER" || adminUser.id === call.author.id);

  return (
    <main className="min-h-screen">
      <section className="container admin-call-detail py-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link href="/admin/calls" className="text-xs text-[var(--accent)]">{t("← CALLS & SETUPS")}</Link>
          <div className="flex flex-wrap gap-3">
            {canEdit ? <Link href={`/admin/calls/${call.id}/edit`} className="rounded-full border border-[var(--line)] px-5 py-3 text-xs font-semibold">{t("EDIT DRAFT")}</Link> : null}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="admin-call-detail__content min-w-0">
            <div className="mb-7 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(call.status)}</span>
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] tracking-wider">{t(call.visibility === "ALPHA_PLUS" ? "Alpha Plus" : "Public")}</span>
              <span className="muted text-xs">{t("Setup")} #{call.setupNumber} · {t(call.horizon === "SHORT_TERM" ? "Short-term" : "Mid-term")}</span>
            </div>

            <p className="eyebrow mb-3">{t("CALL / SIGNAL SETUP")}</p>
            <h1 className="section-title admin-call-detail__title">{call.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
              <span>{call.opportunity.symbol} · {call.opportunity.chainId}</span>
              <span>{t(call.deliveryType === "COMMUNITY_CALL" ? "Community call" : "Personal analysis")}</span>
              <span>{t("Risk")}: {t(call.riskLevel)}</span>
            </div>
            <div className="admin-call-detail__meta mt-7 flex flex-wrap gap-5 border-y border-[var(--line)] py-4 text-xs text-[var(--muted)]">
              <span>{t("Author")}: {call.author.displayName}</span>
              <span>{t("Reviewer")}: {call.reviewer?.displayName ?? t("Not reviewed")}</span>
              <span>{t("Publisher")}: {call.publisher?.displayName ?? t("Not issued")}</span>
              <span>{call.revisions.length} {t(call.revisions.length === 1 ? "revision" : "revisions")}</span>
            </div>

            <section className="mt-9">
              <h2 className="text-sm font-semibold">{t("Original setup thesis")}</h2>
              <p className="admin-call-detail__prose muted mt-3 whitespace-pre-wrap text-sm leading-7">{call.thesis}</p>
            </section>

            <section className="panel mt-8 p-6 md:p-8">
              <p className="eyebrow">{t("ISSUED PRICE PLAN")}</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="muted text-[10px]">{t("ENTRY RANGE")} · {call.quoteSymbol}</p>
                  <p className="admin-call-detail__numeric mt-2 font-mono text-lg">{call.entryMin}{call.entryMax ? ` – ${call.entryMax}` : ""}</p>
                </div>
                <div>
                  <p className="muted text-[10px]">{t("INVALIDATION PRICE")} · {call.quoteSymbol}</p>
                  <p className="admin-call-detail__numeric mt-2 font-mono text-lg">{call.invalidationPrice ?? t("Not specified")}</p>
                </div>
              </div>
              <div className="mt-6 border-t border-[var(--line)] pt-5">
                <p className="muted text-[10px]">{t("INVALIDATION CONDITION")}</p>
                <p className="admin-call-detail__prose mt-2 whitespace-pre-wrap text-sm leading-6">{call.invalidationRule}</p>
              </div>
              <div className="mt-6 border-t border-[var(--line)] pt-5">
                <p className="muted text-[10px]">{t("TARGET LEVELS")} · {call.quoteSymbol}</p>
                <ol className="mt-3 space-y-3">
                  {Array.isArray(call.targetLevels) ? call.targetLevels.map((target, index) => (
                    <li key={index} className="admin-call-detail__target-row flex min-w-0 items-center justify-between gap-4 text-sm">
                      <span className="admin-call-detail__target-label">{typeof target === "object" && target && "label" in target ? String(target.label) : `${t("Target")} ${index + 1}`}</span>
                      <code className="admin-call-detail__target-price">{typeof target === "object" && target && "price" in target ? String(target.price) : "—"}</code>
                    </li>
                  )) : null}
                </ol>
              </div>
            </section>

            {call.sources.length > 0 ? (
              <section className="mt-10 border-t border-[var(--line)] pt-6">
                <h2 className="text-sm font-semibold">{t("Sources and evidence")}</h2>
                <ul className="mt-4 space-y-3">
                  {call.sources.map((source) => (
                    <li key={source.id}>
                      <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--accent)] hover:underline">{source.title}</a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="mt-10 border-t border-[var(--line)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{t("Append-only live activity")}</h2>
                <span className="muted text-xs">{call.events.length} {t(call.events.length === 1 ? "event" : "events")}</span>
              </div>
              {call.events.length === 0 ? (
                <p className="muted mt-4 text-sm">{t("No live updates have been appended.")}</p>
              ) : (
                <ol className="mt-5 space-y-6">
                  {call.events.map((event) => (
                    <li key={event.id} className="border-l border-[var(--accent)]/40 pl-5">
                      <div className="admin-call-detail__event-meta flex flex-wrap items-center gap-3 text-[10px] text-[var(--muted)]">
                        <time dateTime={event.occurredAt}>{formatUtcDate(event.occurredAt, adminLocale)}</time>
                        <span>{t(event.eventType)}</span>
                        <span>{t("By")} {event.author.displayName}</span>
                      </div>
                      <RichTextRenderer document={event.body} className="article-copy mt-3 space-y-3 text-sm leading-7" />
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <aside className="space-y-5">
            <CallWorkflowActions
              callId={call.id}
              status={call.status}
              isOwner={adminUser.role === "OWNER" && (call.status === "PUBLISHED" || adminUser.id !== call.author.id)}
              canEdit={canEdit}
            />
            {canAppendEvent ? <CallEventEditor callId={call.id} /> : null}
            <div className="admin-call-detail__lifecycle panel space-y-3 p-5 text-xs">
              <p className="eyebrow">{t("LIFECYCLE TIMELINE")}</p>
              <p className="muted">{t("Submitted")}: {call.submittedAt ? <time dateTime={call.submittedAt}>{formatUtcDate(call.submittedAt, adminLocale)}</time> : "—"}</p>
              <p className="muted">{t("Approved")}: {call.approvedAt ? <time dateTime={call.approvedAt}>{formatUtcDate(call.approvedAt, adminLocale)}</time> : "—"}</p>
              <p className="muted">{t("Issued")}: {call.issuedAt ? <time dateTime={call.issuedAt}>{formatUtcDate(call.issuedAt, adminLocale)}</time> : "—"}</p>
              <p className="muted">{t("Archived")}: {call.archivedAt ? <time dateTime={call.archivedAt}>{formatUtcDate(call.archivedAt, adminLocale)}</time> : "—"}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
