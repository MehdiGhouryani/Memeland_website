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
    title: "Opportunities",
    description: "Explore MEMELAND opportunity profiles, project narratives, research theses, catalysts and risks.",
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
      eyebrow="OPPORTUNITY RADAR"
      title="Explore the story behind the opportunity."
      description="A research-led directory for selected tokens, protocols and emerging narratives. Review the thesis, catalysts, uncertainties and risks before forming a view. Coverage is not an endorsement."
    >
      {projects.items.length === 0 && pageNumber === 1 ? (
        <div className="panel p-8 md:p-12">
          <p className="eyebrow">OPPORTUNITY DIRECTORY</p>
          <h2 className="mt-5 text-2xl">No opportunities have been published yet.</h2>
          <p className="muted mt-3 max-w-xl text-sm leading-7">
            Opportunity profiles will appear only after research review and independent editorial approval. Token-specific fields will be shown when verified information is available.
          </p>
        </div>
      ) : projects.items.length === 0 ? (
        <div className="panel p-8">
          <h2 className="text-xl">No more opportunities on this page.</h2>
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
                  <Link href={`/projects/${project.slug}`} className="transition-colors hover:text-[var(--accent)]">
                    {project.name}
                  </Link>
                </h2>
                {project.opportunity.opportunityType === "TOKEN" ? (
                  <div className="mt-4 flex flex-wrap gap-2 text-[10px]">
                    <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[var(--accent)]">{project.opportunity.symbol}</span>
                    <span className="rounded-full border border-[var(--line)] px-3 py-1 text-[var(--muted)]">{project.opportunity.chainId}</span>
                  </div>
                ) : project.opportunity.opportunityType !== "UNCLASSIFIED" ? (
                  <div className="mt-4"><span className="rounded-full border border-[var(--line)] px-3 py-1 text-[10px] text-[var(--muted)]">{project.opportunity.opportunityType}</span></div>
                ) : null}
                <p className="muted mt-4 flex-1 text-sm leading-7">{project.summary}</p>
                <Link href={`/projects/${project.slug}`} className="mt-8 border-t border-[var(--line)] pt-5 text-xs font-semibold text-[var(--accent)]">
                  EXPLORE OPPORTUNITY ↗
                </Link>
              </article>
            ))}
          </div>
          <nav aria-label="Opportunity pagination" className="mt-10 flex items-center justify-between border-t border-[var(--line)] pt-6">
            {pageNumber > 1 ? (
              <Link href={pageNumber === 2 ? "/projects" : `/projects?page=${pageNumber - 1}`} className="text-xs text-[var(--accent)]">← NEWER OPPORTUNITIES</Link>
            ) : <span />}
            <span className="muted text-xs">Page {pageNumber}</span>
            {projects.hasMore ? (
              <Link href={`/projects?page=${pageNumber + 1}`} className="text-xs text-[var(--accent)]">OLDER OPPORTUNITIES →</Link>
            ) : <span />}
          </nav>
        </>
      )}
    </PageFrame>
  );
}
