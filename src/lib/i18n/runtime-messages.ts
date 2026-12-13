import type { SupportedLocale } from "./locales";

// Error boundaries also run on the client. Keep their copy independent of page content.
export const runtimeMessages = {
  en: {
    loadingTitle: "Loading MemeLand…",
    loadingDescription: "Please wait while the page loads.",
    errorEyebrow: "MemeLand / RECOVERY",
    errorTitle: "This page could not be loaded.",
    errorDescription: "We couldn't load this page. Try again or go back to the home page.",
    retry: "Try again",
    backHome: "Back to Home",
  },
  fa: {
    loadingTitle: "صفحه در حال بارگذاری است…",
    loadingDescription: "کمی صبر کنید؛ صفحه در حال بارگذاری است.",
    errorEyebrow: "MemeLand / بازیابی",
    errorTitle: "بارگذاری این صفحه ممکن نشد.",
    errorDescription: "بارگذاری صفحه با مشکل روبه‌رو شد. دوباره تلاش کنید یا به خانه برگردید.",
    retry: "تلاش دوباره",
    backHome: "بازگشت به خانه",
  },
} as const satisfies Record<SupportedLocale, Record<string, string>>;
