import type { SupportedLocale } from "./locales";

// Error boundaries also run on the client. Keep their copy independent of page content.
export const runtimeMessages = {
  en: {
    loadingTitle: "Preparing MemeLand…",
    loadingDescription: "Loading the page and its published content.",
    errorEyebrow: "MemeLand / RECOVERY",
    errorTitle: "This page could not be loaded.",
    errorDescription: "Something went wrong while preparing this page. You can try again or return to the home page.",
    retry: "Try again",
    backHome: "Back to Home",
  },
  fa: {
    loadingTitle: "MemeLand در حال آماده‌سازی است…",
    loadingDescription: "صفحه و محتوای منتشرشده در حال بارگذاری هستند.",
    errorEyebrow: "MemeLand / بازیابی",
    errorTitle: "بارگذاری این صفحه ممکن نشد.",
    errorDescription: "هنگام آماده‌سازی صفحه مشکلی رخ داد. می‌توانید دوباره تلاش کنید یا به صفحهٔ خانه برگردید.",
    retry: "تلاش دوباره",
    backHome: "بازگشت به خانه",
  },
} as const satisfies Record<SupportedLocale, Record<string, string>>;
