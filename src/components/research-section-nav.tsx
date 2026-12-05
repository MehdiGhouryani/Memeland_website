import Link from "next/link";

type ResearchSection = "articles" | "opportunities" | "updates";

export function ResearchSectionNav({ active }: { active: ResearchSection }) {
  return (
    <nav className="research-section-nav" aria-label="Research sections">
      <Link
        href="/research"
        aria-current={active === "articles" ? "page" : undefined}
        className="research-section-nav__link"
      >
        Articles
      </Link>
      <Link
        href="/projects"
        aria-current={active === "opportunities" ? "page" : undefined}
        className="research-section-nav__link"
      >
        Opportunities
      </Link>
      <Link
        href="/updates"
        aria-current={active === "updates" ? "page" : undefined}
        className="research-section-nav__link"
      >
        Updates
      </Link>
    </nav>
  );
}
