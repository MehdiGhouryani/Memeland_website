import { BrandMark, BrandWordmark } from "@/components/brand-mark";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";

export async function RouteLoadingView() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).runtime;

  return (
    <main className="runtime-loading" aria-busy="true">
      <div className="runtime-loading__content">
        <div className="runtime-loading__brand">
          <BrandMark />
          <BrandWordmark />
        </div>
        <div className="runtime-loading__status" role="status" aria-live="polite">
          {copy.loadingTitle} <span className="sr-only">{copy.loadingDescription}</span>
        </div>
        <div className="runtime-loading__skeleton" aria-hidden="true">
          <div className="runtime-loading__line runtime-loading__line--title" />
          <div className="runtime-loading__line runtime-loading__line--wide" />
          <div className="runtime-loading__line runtime-loading__line--medium" />
          <div className="runtime-loading__cards">
            <div className="runtime-loading__card" />
            <div className="runtime-loading__card" />
          </div>
        </div>
      </div>
    </main>
  );
}
