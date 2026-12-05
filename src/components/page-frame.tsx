import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function PageFrame({
  eyebrow,
  title,
  description,
  children,
  layout = "default",
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  layout?: "default" | "article";
}) {
  return (
    <main className={`min-h-screen page-frame${layout === "article" ? " page-frame--article" : ""}`}>
      <SiteHeader />
      <section className="container page-intro">
        <header className="page-intro__heading">
          <p className="eyebrow mb-5">{eyebrow}</p>
          <h1 className="display max-w-4xl">{title}</h1>
          <p className="muted mt-7 max-w-2xl text-base leading-8">{description}</p>
        </header>
        <div className="page-intro__content mt-16">{children}</div>
      </section>
      <SiteFooter />
    </main>
  );
}
