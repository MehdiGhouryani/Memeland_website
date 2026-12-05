import Link from "next/link";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function PageFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="container page-intro">
        <p className="eyebrow mb-5">{eyebrow}</p>
        <h1 className="display max-w-4xl">{title}</h1>
        <p className="muted mt-7 max-w-2xl text-base leading-8">{description}</p>
        <div className="mt-16">{children}</div>
      </section>
      <SiteFooter />
    </main>
  );
}
