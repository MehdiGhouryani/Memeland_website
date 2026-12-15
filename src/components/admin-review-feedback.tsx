import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";

type ReviewFeedback = {
  reason: string;
  requestedBy: string;
  requestedAt: string;
};

export async function AdminReviewFeedback({ feedback }: { feedback: ReviewFeedback | null }) {
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (!feedback) return null;

  const requestedAt = new Date(feedback.requestedAt);
  const formattedDate = Number.isNaN(requestedAt.getTime())
    ? feedback.requestedAt
    : new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }).format(requestedAt);

  return (
    <section className="panel mt-8 p-5 md:p-6" aria-labelledby="latest-review-feedback-title">
      <p className="eyebrow">{t("LATEST REVIEW FEEDBACK")}</p>
      <h2 id="latest-review-feedback-title" className="mt-2 text-sm font-semibold">{t("Changes requested")}</h2>
      <div className="muted mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span>From {feedback.requestedBy}</span>
        <time dateTime={feedback.requestedAt}>{formattedDate} UTC</time>
      </div>
      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{feedback.reason}</p>
    </section>
  );
}
