import type { SupportedLocale } from "./locales";

export type CallsMessages = {
  eyebrow: string; title: string; description: string; filters: string; active: string;
  tokenSymbol: string; symbolPlaceholder: string; timeHorizon: string; allHorizons: string;
  shortTerm: string; midTerm: string; riskLevel: string; allRiskLevels: string;
  low: string; medium: string; high: string; extreme: string; applyFilters: string;
  clear: string; pagination: string; newerCalls: string; olderCalls: string; page: string;
  public: string; alphaPlus: string; audience: string; publicCalls: string;
  noFilteredCalls: string; noCalls: string; tryDifferentFilters: string;
  reviewedCallsWillAppear: string; clearFilters: string; exploreOpportunities: string;
  viewSetup: string; riskSuffix: string; setup: string; communityCall: string;
  personalAnalysis: string; publicEyebrow: string; memberOnly: string;
  alphaPlusDescription: string; privateAnalysis: string; alphaPlusEyebrow: string;
  noAlphaPlusCalls: string; noAlphaPlusDescription: string; signInForVip: string; memberWithoutVip: string;
  publicSignal: string; alphaPlusSignal: string; callNotFound: string; issued: string; by: string; riskLevelLabel: string;
  tokenIdentity: string; opportunity: string; viewOpportunity: string; originalThesis: string;
  originalPricePlan: string; entryRange: string; invalidationPrice: string; notSpecified: string;
  invalidationCondition: string; targetLevels: string; liveActivity: string; setupTimeline: string;
  sourcesEvidence: string; riskPerformanceNote: string; riskDisclaimer: string;
  events: Record<string, string>; horizons: Record<string, string>;
  deliveryTypes: Record<string, string>; risks: Record<string, string>;
};

const messageCatalog = {
  en: {
    language: { name: "English", switchLabel: "Language" },
    navigation: {
      home: "Home", research: "Research", opportunities: "Opportunities", updates: "Updates",
      publicCalls: "Public Calls", about: "About", contact: "Contact",
      main: "Main navigation", mobile: "Primary mobile navigation", footer: "Footer navigation", memberLogin: "Member sign in",
    },
    footer: {
      tagline: "DEX market insights. Meme culture. Clear perspective.",
      rights: "All rights reserved.",
      disclaimer: "Digital assets are volatile and may result in loss. MEMELAND content is informational only and is not investment advice or a recommendation to trade. Verify information independently.",
    },
    notFound: {
      eyebrow: "404 / PAGE NOT FOUND", title: "Lost in the noise?",
      description: "The page you are looking for may have moved or may no longer be available.",
      backHome: "Back to Home",
    },
    home: {
      eyebrow: "MEMELAND · DEX MARKET INSIGHTS", titleLead: "Research the opportunity.",
      titleAccent: "Follow what changes.",
      description: "Public project research, clear context and a running record of material updates across DEX markets.",
      exploreResearch: "Explore Research", latestUpdates: "Latest updates",
      whatIsChanging: "WHAT IS CHANGING", allUpdates: "All updates",
      updatesEmpty: "Reviewed project updates will appear here after publication.",
      researchLibrary: "THE RESEARCH LIBRARY", researchTitle: "The work behind the market.",
      researchDescription: "Long-form analysis and public project profiles, gathered in one place.",
      articlesEyebrow: "01 / ARTICLES", articlesTitle: "Research & insights",
      articlesDescription: "Read analysis, explainers and market perspectives.",
      articlesAction: "Browse articles", opportunitiesEyebrow: "02 / OPPORTUNITIES",
      opportunitiesTitle: "Project profiles",
      opportunitiesDescription: "Explore selected projects with their research context.",
      opportunitiesAction: "Explore opportunities",
    },
    member: {
      eyebrow: "MEMBER ACCESS", title: "Sign in to MEMELAND",
      description: "MEMELAND member access is invitation-only. Enter the email address approved by the MEMELAND team to receive a one-time sign-in code.",
      email: "EMAIL ADDRESS", sendCode: "SEND SIGN-IN CODE", code: "SIX-DIGIT CODE",
      verifyCode: "VERIFY & SIGN IN",
      sent: "If this email belongs to an active member account, a sign-in code has been sent. Check your inbox.",
      resend: "SEND A NEW CODE", back: "CHANGE EMAIL",
      genericError: "We could not complete sign-in. Check the email and code, then try again.",
      sending: "SENDING…", verifying: "VERIFYING…",
      inviteOnly: "Member accounts are created by MEMELAND administrators. Public self-registration is disabled.",
      accountEyebrow: "MEMBER ACCOUNT", accountTitle: "Your MEMELAND access",
      accountDescription: "Your member identity and current access permissions.",
      signedInAs: "SIGNED IN AS", alphaPlusActive: "ALPHA PLUS ACCESS ACTIVE",
      alphaPlusInactive: "NO ACTIVE ALPHA PLUS ACCESS", expires: "Access expires",
      noExpiry: "No expiry date", contactOwner: "Alpha Plus access is assigned or revoked by the MEMELAND team.",
      signOut: "SIGN OUT", backToResearch: "BACK TO RESEARCH",
    },
    calls: {
      eyebrow: "CALLS & SETUPS", title: "Market ideas, with context.",
      description: "Explore published MEMELAND setups and their original trading terms. Each Call has its own timestamp, risk context and invalidation condition.",
      filters: "Filters", active: "Active", tokenSymbol: "Token symbol", symbolPlaceholder: "e.g. ETH",
      timeHorizon: "Time horizon", allHorizons: "All horizons", shortTerm: "Short term", midTerm: "Mid term",
      riskLevel: "Risk level", allRiskLevels: "All risk levels", low: "Low", medium: "Medium",
      high: "High", extreme: "Extreme", applyFilters: "Apply filters", clear: "Clear",
      pagination: "Call pagination", newerCalls: "Newer Calls", olderCalls: "Older Calls", page: "Page",
      public: "Public", alphaPlus: "Alpha Plus", audience: "Choose Call audience",
      publicCalls: "Public Calls", noFilteredCalls: "No public Calls match these filters.",
      noCalls: "No public calls are published yet.",
      tryDifferentFilters: "Try a different symbol, time horizon or risk level.",
      reviewedCallsWillAppear: "Published and independently reviewed setups will appear here when available.",
      clearFilters: "Clear filters", exploreOpportunities: "Explore opportunities", viewSetup: "View setup",
      riskSuffix: "risk", setup: "Setup", communityCall: "Community call", personalAnalysis: "Personal analysis",
      publicEyebrow: "PUBLIC CALLS", memberOnly: "Member-only analysis",
      alphaPlusDescription: "Alpha Plus content is private and is not included in the public Calls list. Membership access is managed by MEMELAND.",
      privateAnalysis: "Private analysis remains protected.",
      alphaPlusEyebrow: "ALPHA PLUS SIGNALS", noAlphaPlusCalls: "No Alpha Plus signals have been published yet.",
      noAlphaPlusDescription: "Approved member-only setups will appear here after publication.",
      signInForVip: "SIGN IN TO VIEW MEMBER SIGNALS",
      memberWithoutVip: "Your account is active, but Alpha Plus access has not been granted. Contact the MEMELAND team.",
      publicSignal: "PUBLIC CALL / SIGNAL", alphaPlusSignal: "ALPHA PLUS / PRIVATE SIGNAL", callNotFound: "Call not found",
      issued: "Issued", by: "By", riskLevelLabel: "Risk", tokenIdentity: "TOKEN IDENTITY",
      opportunity: "Opportunity", viewOpportunity: "VIEW OPPORTUNITY PROFILE",
      originalThesis: "ORIGINAL THESIS", originalPricePlan: "ORIGINAL PRICE PLAN",
      entryRange: "ENTRY RANGE", invalidationPrice: "INVALIDATION PRICE", notSpecified: "Not specified",
      invalidationCondition: "INVALIDATION CONDITION", targetLevels: "TARGET LEVELS",
      liveActivity: "APPEND-ONLY LIVE ACTIVITY", setupTimeline: "Setup timeline",
      sourcesEvidence: "Sources and evidence", riskPerformanceNote: "RISK & PERFORMANCE NOTE",
      riskDisclaimer: "This is a timestamped trading setup, not an assurance of execution or profit. DEX tokens can be volatile, illiquid or subject to contract and liquidity risks. Price targets and quoted market highs are not proof of realised member returns. This content is informational and is not investment advice.",
      events: {
        COMMENTARY: "Commentary", ENTRY_FILLED: "Entry filled", TARGET_REACHED: "Target reached",
        STOP_HIT: "Stop hit", PARTIAL_EXIT: "Partial exit", CLOSED: "Closed",
        AMENDMENT: "Amendment", NOTE: "Note",
      },
      horizons: { short: "Short term", mid: "Mid term" },
      deliveryTypes: { community: "Community call", personal: "Personal analysis" },
      risks: { LOW: "Low", MEDIUM: "Medium", HIGH: "High", EXTREME: "Extreme" },
    } satisfies CallsMessages,
  },
  fa: {
    language: { name: "فارسی", switchLabel: "زبان" },
    navigation: {
      home: "خانه", research: "پژوهش", opportunities: "فرصت‌ها", updates: "به‌روزرسانی‌ها",
      publicCalls: "سیگنال‌های عمومی", about: "درباره ما", contact: "تماس",
      main: "ناوبری اصلی", mobile: "ناوبری اصلی موبایل", footer: "پیوندهای پایین صفحه", memberLogin: "ورود اعضا",
    },
    footer: {
      tagline: "بینش بازار DEX، فرهنگ میم و نگاهی شفاف.",
      rights: "تمامی حقوق محفوظ است.",
      disclaimer: "دارایی‌های دیجیتال پرنوسان‌اند و ممکن است موجب زیان شوند. محتوای مم‌لند صرفاً اطلاع‌رسانی است و توصیه سرمایه‌گذاری یا پیشنهاد معامله محسوب نمی‌شود. اطلاعات را مستقلاً بررسی کنید.",
    },
    notFound: {
      eyebrow: "۴۰۴ / صفحه پیدا نشد", title: "در میان شلوغی گم شده‌اید؟",
      description: "صفحه‌ای که به دنبال آن هستید ممکن است جابه‌جا شده باشد یا دیگر در دسترس نباشد.",
      backHome: "بازگشت به خانه",
    },
    home: {
      eyebrow: "مم‌لند · بینش بازار DEX", titleLead: "فرصت را با پژوهش بشناسید.",
      titleAccent: "تغییرات را دنبال کنید.",
      description: "پژوهش عمومی پروژه‌ها، زمینه روشن و سابقه‌ای پیوسته از تغییرات مهم در بازارهای DEX.",
      exploreResearch: "مشاهده پژوهش‌ها", latestUpdates: "آخرین به‌روزرسانی‌ها",
      whatIsChanging: "چه چیزی در حال تغییر است", allUpdates: "همه به‌روزرسانی‌ها",
      updatesEmpty: "به‌روزرسانی‌های بررسی‌شده پس از انتشار در این بخش نمایش داده می‌شوند.",
      researchLibrary: "کتابخانه پژوهش", researchTitle: "پژوهش پشت پرده بازار.",
      researchDescription: "تحلیل‌های تفصیلی و پروفایل عمومی پروژه‌ها، در یک مجموعه.",
      articlesEyebrow: "۰۱ / مقاله‌ها", articlesTitle: "پژوهش و بینش بازار",
      articlesDescription: "تحلیل‌ها، توضیحات آموزشی و دیدگاه‌های بازار را بخوانید.",
      articlesAction: "مرور مقاله‌ها", opportunitiesEyebrow: "۰۲ / فرصت‌ها",
      opportunitiesTitle: "پروفایل پروژه‌ها",
      opportunitiesDescription: "پروژه‌های منتخب را همراه با زمینه پژوهشی آن‌ها بررسی کنید.",
      opportunitiesAction: "مشاهده فرصت‌ها",
    },
    member: {
      eyebrow: "دسترسی اعضا", title: "ورود به مم‌لند",
      description: "ورود اعضای مم‌لند فقط با دعوت امکان‌پذیر است. ایمیلی را وارد کنید که توسط تیم مم‌لند تأیید شده است تا کد یک‌بارمصرف دریافت کنید.",
      email: "آدرس ایمیل", sendCode: "ارسال کد ورود", code: "کد شش‌رقمی",
      verifyCode: "تأیید و ورود",
      sent: "اگر این ایمیل متعلق به یک حساب فعال باشد، کد ورود ارسال شده است. صندوق ورودی خود را بررسی کنید.",
      resend: "ارسال کد جدید", back: "تغییر ایمیل",
      genericError: "ورود انجام نشد. ایمیل و کد را بررسی و دوباره تلاش کنید.",
      sending: "در حال ارسال…", verifying: "در حال بررسی…",
      inviteOnly: "حساب اعضا فقط توسط مدیران مم‌لند ایجاد می‌شود و ثبت‌نام عمومی غیرفعال است.",
      accountEyebrow: "حساب کاربری عضو", accountTitle: "دسترسی شما در مم‌لند",
      accountDescription: "هویت کاربری و مجوزهای دسترسی فعال شما.",
      signedInAs: "حساب واردشده", alphaPlusActive: "دسترسی آلفا پلاس فعال است",
      alphaPlusInactive: "دسترسی آلفا پلاس فعال ندارید", expires: "تاریخ انقضا",
      noExpiry: "بدون تاریخ انقضا", contactOwner: "دسترسی آلفا پلاس فقط توسط تیم مم‌لند اعطا یا لغو می‌شود.",
      signOut: "خروج از حساب", backToResearch: "بازگشت به پژوهش‌ها",
    },
    calls: {
      eyebrow: "سیگنال‌ها و موقعیت‌ها", title: "ایده‌های معاملاتی، همراه با شواهد.",
      description: "سیگنال‌های منتشرشده مم‌لند را همراه با شرایط اولیه، زمان انتشار، سطح ریسک و شرط ابطال بررسی کنید.",
      filters: "فیلترها", active: "فعال", tokenSymbol: "نماد دارایی", symbolPlaceholder: "مثلاً ETH",
      timeHorizon: "بازه زمانی", allHorizons: "همه بازه‌ها", shortTerm: "کوتاه‌مدت", midTerm: "میان‌مدت",
      riskLevel: "سطح ریسک", allRiskLevels: "همه سطوح ریسک", low: "کم", medium: "متوسط",
      high: "زیاد", extreme: "بسیار زیاد", applyFilters: "اعمال فیلترها", clear: "پاک‌کردن",
      pagination: "صفحه‌بندی سیگنال‌ها", newerCalls: "سیگنال‌های جدیدتر",
      olderCalls: "سیگنال‌های قدیمی‌تر", page: "صفحه", public: "عمومی", alphaPlus: "آلفا پلاس",
      audience: "انتخاب نوع دسترسی سیگنال", publicCalls: "سیگنال‌های عمومی",
      noFilteredCalls: "سیگنالی با این فیلترها پیدا نشد.", noCalls: "هنوز سیگنال عمومی منتشر نشده است.",
      tryDifferentFilters: "نماد دارایی، بازه زمانی یا سطح ریسک دیگری را امتحان کنید.",
      reviewedCallsWillAppear: "سیگنال‌های تأیید و منتشرشده در این بخش نمایش داده خواهند شد.",
      clearFilters: "پاک‌کردن فیلترها", exploreOpportunities: "بررسی فرصت‌ها",
      viewSetup: "مشاهده جزئیات", riskSuffix: "ریسک", setup: "موقعیت",
      communityCall: "سیگنال عمومی جامعه", personalAnalysis: "تحلیل شخصی",
      publicEyebrow: "سیگنال‌های عمومی", memberOnly: "تحلیل ویژه اعضا",
      alphaPlusDescription: "محتوای آلفا پلاس خصوصی است و در فهرست عمومی نمایش داده نمی‌شود. دسترسی اعضا توسط مم‌لند مدیریت می‌شود.",
      privateAnalysis: "محتوای خصوصی محافظت می‌شود.",
      alphaPlusEyebrow: "سیگنال‌های آلفا پلاس", noAlphaPlusCalls: "هنوز سیگنال ویژه‌ای منتشر نشده است.",
      noAlphaPlusDescription: "موقعیت‌های تأییدشدهٔ ویژه اعضا پس از انتشار در این بخش نمایش داده می‌شوند.",
      signInForVip: "ورود برای مشاهده سیگنال‌های اعضا",
      memberWithoutVip: "حساب شما فعال است، اما هنوز دسترسی آلفا پلاس برای آن صادر نشده است. با تیم مم‌لند تماس بگیرید.",
      publicSignal: "سیگنال عمومی", alphaPlusSignal: "سیگنال خصوصی آلفا پلاس", callNotFound: "سیگنال پیدا نشد",
      issued: "زمان انتشار", by: "نویسنده", riskLevelLabel: "ریسک", tokenIdentity: "مشخصات توکن",
      opportunity: "فرصت پژوهشی", viewOpportunity: "مشاهده پروفایل فرصت",
      originalThesis: "فرضیه اولیه", originalPricePlan: "برنامه قیمت اولیه",
      entryRange: "محدوده ورود", invalidationPrice: "قیمت ابطال", notSpecified: "تعیین نشده",
      invalidationCondition: "شرط ابطال تحلیل", targetLevels: "اهداف قیمتی",
      liveActivity: "رویدادهای ثبت‌شده", setupTimeline: "تاریخچه موقعیت",
      sourcesEvidence: "منابع و شواهد", riskPerformanceNote: "توضیحات ریسک و عملکرد",
      riskDisclaimer: "این محتوا یک سیگنال زمان‌دار است و تضمینی برای اجرا یا سود ایجاد نمی‌کند. توکن‌های DEX ممکن است پرنوسان، کم‌نقدشونده یا دارای ریسک قرارداد و نقدینگی باشند. اهداف قیمتی و سقف‌های ثبت‌شده، اثبات‌کننده سود تحقق‌یافته اعضا نیستند. این محتوا صرفاً اطلاع‌رسانی است و توصیه سرمایه‌گذاری محسوب نمی‌شود.",
      events: {
        COMMENTARY: "توضیحات", ENTRY_FILLED: "ورود انجام شد", TARGET_REACHED: "هدف محقق شد",
        STOP_HIT: "حد ضرر فعال شد", PARTIAL_EXIT: "خروج بخشی از موقعیت", CLOSED: "موقعیت بسته شد",
        AMENDMENT: "اصلاحیه", NOTE: "یادداشت",
      },
      horizons: { short: "کوتاه‌مدت", mid: "میان‌مدت" },
      deliveryTypes: { community: "سیگنال جامعه", personal: "تحلیل شخصی" },
      risks: { LOW: "کم", MEDIUM: "متوسط", HIGH: "زیاد", EXTREME: "بسیار زیاد" },
    } satisfies CallsMessages,
  },
} as const satisfies Record<SupportedLocale, {
  language: { name: string; switchLabel: string };
  navigation: Record<string, string>;
  footer: Record<string, string>;
  notFound: Record<string, string>;
  home: Record<string, string>;
  member: Record<string, string>;
  calls: CallsMessages;
}>;

export type MessageCatalog = (typeof messageCatalog)[SupportedLocale];

export function getMessages(locale: SupportedLocale): MessageCatalog {
  return messageCatalog[locale];
}
