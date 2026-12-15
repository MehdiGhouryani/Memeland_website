import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { env } from "@/lib/env";
import { localizePathname } from "@/lib/i18n/locales";
import { contentLocaleSchema, richTextDocumentSchema } from "@/modules/content/contracts";
import { getAdminArticle } from "@/modules/content/article-service";
import { ResearchArticleTemplate } from "@/components/research-article-template";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Private article preview | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function AdminArticlePreviewPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);

  const { translationId } = await params;
  let article;
  try {
    article = await getAdminArticle(translationId);
  } catch {
    notFound();
  }

  const locale = contentLocaleSchema.parse(article.locale);
  const body = richTextDocumentSchema.safeParse(article.body);
  if (!body.success) notFound();

  const canonicalPath = localizePathname("/research/" + article.slug, locale);
  const expectedPublicUrl = new URL(canonicalPath, env.APP_URL).toString();
  const seoTitle = article.seoTitle ?? article.title;
  const seoDescription = article.seoDescription ?? article.excerpt;

  return (
    <>
      <section className="container max-w-5xl pt-8">
        <div className="panel space-y-5 border border-[var(--line-strong)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">PRIVATE PREVIEW · {article.status.replaceAll("_", " ")}</p>
              <h1 className="mt-2 text-xl font-semibold">{t("Article publication preview")}</h1>
            </div>
            <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px]">{t("NOINDEX")}</span>
          </div>
          <p className="muted text-xs leading-6">
            {t("This page is private to the authenticated Admin workspace and always noindex. The public URL below is only eligible after this locale is approved and published.")}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--line)] p-4">
              <p className="eyebrow">{t("EXPECTED PUBLIC CANONICAL")}</p>
              <p className="mt-2 break-all text-xs text-[var(--accent)]">{expectedPublicUrl}</p>
              <p className="muted mt-2 text-[10px]">Locale: {locale.toUpperCase()} · Publication status: {article.status}</p>
            </div>
            <div className="rounded-xl border border-[var(--line)] p-4">
              <p className="eyebrow">SEO TITLE · {seoTitle.length}/70</p>
              <p className="mt-2 text-sm">{seoTitle}</p>
              <p className={seoTitle.length > 70 ? "mt-2 text-[10px] text-[var(--danger)]" : "muted mt-2 text-[10px]"}>
                {seoTitle.length > 70 ? "Title exceeds the editorial target." : "Within the 70-character editorial target."}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--line)] p-4">
            <p className="eyebrow">SEARCH DESCRIPTION · {seoDescription.length}/160</p>
            <p className="muted mt-2 text-sm leading-6">{seoDescription}</p>
            <p className={seoDescription.length > 160 ? "mt-2 text-[10px] text-[var(--danger)]" : "muted mt-2 text-[10px]"}>
              {seoDescription.length > 160 ? "Description exceeds the editorial target." : "Within the 160-character editorial target."}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--line)] p-4">
            <p className="eyebrow">{t("SOCIAL / SEARCH SNIPPET CHECK")}</p>
            <p className="mt-2 font-semibold">{seoTitle}</p>
            <p className="muted mt-2 text-xs leading-6">{seoDescription}</p>
            <p className="muted mt-2 text-[10px]">{t("No page-specific social image is configured in this preview.")}</p>
          </div>
          <Link href={"/admin/articles/" + article.id} className="inline-flex text-xs text-[var(--accent)]">← BACK TO ARTICLE REVIEW</Link>
        </div>
      </section>
      <ResearchArticleTemplate
        article={{
          slug: article.slug,
          locale,
          title: article.title,
          excerpt: article.excerpt,
          publishedAt: article.publishedAt,
          category: article.category.label && article.category.slug
            ? { label: article.category.label, slug: article.category.slug }
            : null,
          sources: article.sources,
          body: body.data,
          author: { displayName: article.author.displayName },
        }}
        locale={locale}
        preview
        backHref={"/admin/articles/" + article.id}
        backLabel="BACK TO ARTICLE"
      />
    </>
  );
}
