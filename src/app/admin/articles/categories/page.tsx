import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import Link from "next/link";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminArticleCategories } from "@/modules/content/article-service";
import { ArticleCategoryForm } from "./category-form";
import { ArticleCategoryTranslationForm } from "./category-translation-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Article categories | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

const supportedLocales = [
  { value: "en", label: "English" },
  { value: "fa", label: "فارسی" },
] as const;

export default async function ArticleCategoriesPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (adminUser.role !== "OWNER") redirect("/admin/articles");
  const categories = await listAdminArticleCategories();

  return (
    <main className="min-h-screen">
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">{t("EDITORIAL TAXONOMY")}</p>
            <h1 className="section-title">{t("Article categories")}</h1>
            <p className="muted mt-3 max-w-xl text-sm leading-7">
              A stable category key is shared across locales. Each language keeps its own display name and URL slug, so translated Articles can use localized categories without duplicating taxonomy records.
            </p>
          </div>
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">{t("← Articles")}</Link>
        </div>

        <div className="mb-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg">{t("Category translations")}</h2>
            <p className="muted text-xs">{t("English and فارسی · one stable category identity")}</p>
          </div>
          {categories.length === 0 ? (
            <div className="panel p-6">
              <p className="muted text-sm">{t("No categories yet. Add one below, then add its translations.")}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((category) => {
                const missingLocales = supportedLocales.filter(
                  (locale) => !category.translations.some((translation) => translation.locale === locale.value),
                );
                return (
                  <article key={category.id} className="panel p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{category.key}</p>
                        <p className="muted mt-1 text-xs">{category.articleCount} {t("articles linked to this category")}</p>
                      </div>
                      <span className="muted text-[10px]">{category.translations.length}/{supportedLocales.length} {t("languages")}</span>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {category.translations.map((translation) => (
                        <div key={translation.locale} className="rounded-lg border border-[var(--line)] p-4">
                          <p className="eyebrow">{translation.locale.toUpperCase()}</p>
                          <p className="mt-2 font-semibold">{translation.label}</p>
                          <p className="muted mt-1 break-all text-xs">/{translation.slug}</p>
                        </div>
                      ))}
                    </div>
                    {missingLocales.length > 0 ? (
                      <ArticleCategoryTranslationForm categoryId={category.id} availableLocales={missingLocales.map((locale) => ({ value: locale.value, label: locale.label }))} />
                    ) : (
                      <p className="muted mt-4 text-xs">{t("All supported category translations are present.")}</p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <h2 className="mb-4 text-lg">{t("Add English category")}</h2>
        <ArticleCategoryForm />
      </section>
    </main>
  );
}
