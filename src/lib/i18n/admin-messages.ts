import type { SupportedLocale } from "./locales";

type AdminMessages = {
  language: {
    switchToPersian: string;
    switchToEnglish: string;
    persianTarget: string;
    englishTarget: string;
    persianCompact: string;
    englishCompact: string;
  };
  navigation: {
    adminNavigation: string;
    brandLabel: string;
    dashboard: string;
    content: string;
    administration: string;
    browse: string;
    articles: string;
    projects: string;
    projectUpdates: string;
    calls: string;
    performance: string;
    sources: string;
    categories: string;
    members: string;
    adminTeam: string;
    auditLog: string;
    publicSite: string;
    adminMenu: string;
    overviewNavigation: string;
    contentNavigation: string;
    ownerControlsNavigation: string;
    externalNavigation: string;
  };
  login: {
    eyebrow: string;
    title: string;
    description: string;
    email: string;
    password: string;
    signIn: string;
    signingIn: string;
    restrictedNotice: string;
    credentialsError: string;
    unavailableError: string;
  };
};

const adminMessages = {
  en: {
    language: {
      switchToPersian: "Switch admin language to Persian",
      switchToEnglish: "Switch admin language to English",
      persianTarget: "فارسی",
      englishTarget: "English",
      persianCompact: "FA",
      englishCompact: "EN",
    },
    navigation: {
      adminNavigation: "Admin navigation",
      brandLabel: "MemeLand admin workspace",
      dashboard: "Dashboard",
      content: "Content",
      administration: "Administration",
      browse: "Browse",
      articles: "Articles",
      projects: "Projects",
      projectUpdates: "Project updates",
      calls: "Calls",
      performance: "Performance ledger",
      sources: "Sources",
      categories: "Categories",
      members: "Members / VIP",
      adminTeam: "Admin team",
      auditLog: "Audit log",
      publicSite: "Public site ↗",
      adminMenu: "ADMIN MENU",
      overviewNavigation: "Overview navigation",
      contentNavigation: "Content navigation",
      ownerControlsNavigation: "Owner controls navigation",
      externalNavigation: "External navigation",
    },
    login: {
      eyebrow: "RESTRICTED ACCESS",
      title: "Welcome back.",
      description: "Sign in to the MemeLand editorial workspace.",
      email: "EMAIL",
      password: "PASSWORD",
      signIn: "SIGN IN",
      signingIn: "SIGNING IN…",
      restrictedNotice: "Access is restricted to invited MemeLand team members. Public registration is disabled.",
      credentialsError: "Sign in failed. Check your credentials or contact the owner.",
      unavailableError: "Unable to sign in. Please try again.",
    },
  },
  fa: {
    language: {
      switchToPersian: "تغییر زبان پنل به فارسی",
      switchToEnglish: "تغییر زبان پنل به انگلیسی",
      persianTarget: "فارسی",
      englishTarget: "English",
      persianCompact: "فا",
      englishCompact: "EN",
    },
    navigation: {
      adminNavigation: "ناوبری پنل مدیریت",
      brandLabel: "فضای مدیریت MemeLand",
      dashboard: "داشبورد",
      content: "محتوا",
      administration: "مدیریت",
      browse: "مشاهده",
      articles: "مقالات",
      projects: "پروژه‌ها",
      projectUpdates: "به‌روزرسانی پروژه‌ها",
      calls: "کال‌ها",
      performance: "سوابق عملکرد",
      sources: "منابع",
      categories: "دسته‌بندی‌ها",
      members: "اعضا / VIP",
      adminTeam: "تیم مدیریت",
      auditLog: "گزارش رویدادها",
      publicSite: "وب‌سایت عمومی ↗",
      adminMenu: "منوی مدیریت",
      overviewNavigation: "ناوبری نمای کلی",
      contentNavigation: "ناوبری محتوا",
      ownerControlsNavigation: "ابزارهای مالک",
      externalNavigation: "پیوندهای بیرونی",
    },
    login: {
      eyebrow: "دسترسی محدود",
      title: "خوش برگشتید.",
      description: "برای ورود به فضای مدیریت محتوای MemeLand وارد شوید.",
      email: "ایمیل",
      password: "گذرواژه",
      signIn: "ورود",
      signingIn: "در حال ورود…",
      restrictedNotice: "دسترسی فقط برای اعضای دعوت‌شده تیم MemeLand فعال است. ثبت‌نام عمومی غیرفعال است.",
      credentialsError: "ورود انجام نشد. اطلاعات ورود را بررسی کنید یا با مالک تماس بگیرید.",
      unavailableError: "امکان ورود وجود ندارد. دوباره تلاش کنید.",
    },
  },
} as const satisfies Record<SupportedLocale, AdminMessages>;

export function getAdminMessages(locale: SupportedLocale): AdminMessages {
  return adminMessages[locale];
}
