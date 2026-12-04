import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedProjectSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ page?: string }>;
};

function requestedPage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const pageNumber = requestedPage(params.page);
  const projects = await getPublishedProjectSummaries({ locale: "en", page: pageNumber, pageSize: 1 });
  return createPageMetadata({
    title: "Projects",
    description: "Research coverage of digital-asset projects, theses, catalysts, and risks.",
    path: "/projects",
    indexable: pageNumber === 1 && projects.items.length > 0,
  });
}

export default async function ProjectsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const pageNumber = requestedPage(params.page);
  const projects = await getPublishedProjectSummaries({ locale: "en", page: pageNumber, pageSize: 24 });

  return (
    <PageFrame
      eyebrow="PROJECT INTELLIGENCE"
      title="Context before conclusions."
      description="Structured research on selected projects, their underlying theses, catalysts, uncertainties, and risk factors. Coverage is not an endorsement."
    >
      {projects.items.length === 0 && pageNumber === 1 ? (
        <div className="panel p-8 md:p-12">
          <p className="eyebrow">COVERAGE DIRECTORY</p>
          <h2 className="mt-5 text-2xl">No projects have been published yet.</h2>
          <p className="muted mt-3 max-w-xl text-sm leading-7">
            Project profiles will appear only after research review and independent editorial approval.
          </p>
        </div>
      ) : projects.items.length === 0 ? (
        <div className="panel p-8">
          <h2 className="text-xl">No more projects on this page.</h2>
          <Link href="/projects" className="mt-5 inline-flex text-xs text-[var(--accent)]">RETURN TO FIRST PAGE</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {projects.items.map((project) => (
              <article key={project.slug} className="panel flex h-full flex-col p-7 md:p-8">
                <p className="text-[10px] tracking-wider text-[var(--muted)]">
                  <time dateTime={project.publishedAt}>
                    {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(project.publishedAt))}
                  </time>
                  <span className="mx-2">·</span>
                  {project.sources.length} cited sources
                </p>
                <h2 className="mt-6 text-2xl leading-tight">
                  <Link href={\`/projects/\${project.slug}\`} className="transition-colors hover:text-[var(--accent)]">
                    {project.name}
                  </Link>
                </h2>
                <p className="muted mt-4 flex-1 text-sm leading-7">{project.summary}</p>
                <Link href={\`/projects/\${project.slug}\`} className="mt-8 border-t border-[var(--line)] pt-5 text-xs font-semibold text-[var(--accent)]">
                  EXPLORE PROJECT RESEARCH ↗
                </Link>
              </article>
            ))}
          </div>
          <nav aria-label="Project pagination" className="mt-10 flex items-center justify-between border-t border-[var(--line)] pt-6">
            {pageNumber > 1 ? (
              <Link href={pageNumber === 2 ? "/projects" : \`/projects?page=\${pageNumber - 1}\`} className="text-xs text-[var(--accent)]">← NEWER PROJECTS</Link>
            ) : <span />}
            <span className="muted text-xs">Page {pageNumber}</span>
            {projects.hasMore ? (
              <Link href={\`/projects?page=\${pageNumber + 1}\`} className="text-xs text-[var(--accent)]">OLDER PROJECTS →</Link>
            ) : <span />}
          </nav>
        </>
      )}
    </PageFrame>
  );
}
