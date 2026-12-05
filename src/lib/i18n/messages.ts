import type { SupportedLocale } from "./locales";

const messageCatalog = {
  en: {
    language: { name: "English", switchLabel: "Language" },
    navigation: {
      home: "Home",
      research: "Research",
      opportunities: "Opportunities",
      updates: "Updates",
      publicCalls: "Public Calls",
      about: "About",
      contact: "Contact",
      main: "Main navigation",
      mobile: "Primary mobile navigation",
      footer: "Footer navigation",
    },
    footer: {
      tagline: "DEX market insights. Meme culture. Clear perspective.",
      rights: "All rights reserved.",
      disclaimer: "Digital assets are volatile and may result in loss. MEMELAND content is informational only and is not investment advice or a recommendation to trade. Verify information independently.",
    },
    notFound: {
      eyebrow: "404 / PAGE NOT FOUND",
      title: "Lost in the noise?",
      description: "The page you are looking for may have moved or may no longer be available.",
      backHome: "Back to Home",
    },
    home: {
      eyebrow: "MEMELAND · DEX MARKET INSIGHTS",
      titleLead: "Research the opportunity.",
      titleAccent: "Follow what changes.",
      description: "Public project research, clear context and a running record of material updates across DEX markets.",
      exploreResearch: "Explore Research",
      latestUpdates: "Latest updates",
      whatIsChanging: "WHAT IS CHANGING",
      allUpdates: "All updates",
      updatesEmpty: "Reviewed project updates will appear here after publication.",
      researchLibrary: "THE RESEARCH LIBRARY",
      researchTitle: "The work behind the market.",
      researchDescription: "Long-form analysis and public project profiles, gathered in one place.",
      articlesEyebrow: "01 / ARTICLES",
      articlesTitle: "Research & insights",
      articlesDescription: "Read analysis, explainers and market perspectives.",
      articlesAction: "Browse articles",
      opportunitiesEyebrow: "02 / OPPORTUNITIES",
      opportunitiesTitle: "Project profiles",
      opportunitiesDescription: "Explore selected projects with their research context.",
      opportunitiesAction: "Explore opportunities",
    },
  },
  fa: {
    language: { name: "فارسی", switchLabel: "زبان" },
    navigation: {
      home: "خانه",
      research: "پژوهش",
      opportunities: "فرصت‌ها",
      updates: "به‌روزرسانی‌ها",
      publicCalls: "تحلیل‌های عمومی",
      about: "درباره ما",
      contact: "تماس",
      main: "ناوبری اصلی",
      mobile: "ناوبری اصلی موبایل",
      footer: "پیوندهای پایین صفحه",
    },
    footer: {
      tagline: "بینش بازار DEX، فرهنگ میم و نگاهی شفاف.",
      rights: "تمامی حقوق محفوظ است.",
      disclaimer: "دارایی‌های دیجیتال پرنوسان‌اند و ممکن است موجب زیان شوند. محتوای مم‌لند صرفاً اطلاع‌رسانی است و توصیه سرمایه‌گذاری یا پیشنهاد معامله محسوب نمی‌شود. اطلاعات را مستقلاً بررسی کنید.",
    },
    notFound: {
      eyebrow: "۴۰۴ / صفحه پیدا نشد",
      title: "در میان شلوغی گم شده‌اید؟",
      description: "صفحه‌ای که به دنبال آن هستید ممکن است جابه‌جا شده باشد یا دیگر در دسترس نباشد.",
      backHome: "بازگشت به خانه",
    },
    home: {
      eyebrow: "مم‌لند · بینش بازار DEX",
      titleLead: "فرصت را با پژوهش بشناسید.",
      titleAccent: "تغییرات را دنبال کنید.",
      description: "پژوهش عمومی پروژه‌ها، زمینه روشن و سابقه‌ای پیوسته از تغییرات مهم در بازارهای DEX.",
      exploreResearch: "مشاهده پژوهش‌ها",
      latestUpdates: "آخرین به‌روزرسانی‌ها",
      whatIsChanging: "چه چیزی در حال تغییر است",
      allUpdates: "همه به‌روزرسانی‌ها",
      updatesEmpty: "به‌روزرسانی‌های بررسی‌شده پس از انتشار در این بخش نمایش داده می‌شوند.",
      researchLibrary: "کتابخانه پژوهش",
      researchTitle: "پژوهش پشت پرده بازار.",
      researchDescription: "تحلیل‌های تفصیلی و پروفایل عمومی پروژه‌ها، در یک مجموعه.",
      articlesEyebrow: "۰۱ / مقاله‌ها",
      articlesTitle: "پژوهش و بینش بازار",
      articlesDescription: "تحلیل‌ها، توضیحات آموزشی و دیدگاه‌های بازار را بخوانید.",
      articlesAction: "مرور مقاله‌ها",
      opportunitiesEyebrow: "۰۲ / فرصت‌ها",
      opportunitiesTitle: "پروفایل پروژه‌ها",
      opportunitiesDescription: "پروژه‌های منتخب را همراه با زمینه پژوهشی آن‌ها بررسی کنید.",
      opportunitiesAction: "مشاهده فرصت‌ها",
    },
  },
} as const satisfies Record<SupportedLocale, {
  language: { name: string; switchLabel: string };
  navigation: Record<string, string>;
  footer: Record<string, string>;
  notFound: Record<string, string>;
  home: Record<string, string>;
}>;

export type MessageCatalog = (typeof messageCatalog)[SupportedLocale];

export function getMessages(locale: SupportedLocale): MessageCatalog {
  return messageCatalog[locale];
}
