"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type SourceReference = {
  id: string;
  title: string;
  publisher: string | null;
};

type InitialProject = {
  id: string;
  locale: "en" | "fa";
  slug: string;
  name: string;
  summary: string;
  thesis: string;
  risks: unknown;
  catalysts: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceReferenceIds: string[];
};

function slugCandidate(value: string) {
  return value.normalize("NFC").trim().toLowerCase().replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, "");
}

function asLines(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").join("\n") : "";
}

export function ProjectEditor({
  sources,
  initial,
}: {
  sources: SourceReference[];
  initial?: InitialProject;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [thesis, setThesis] = useState(initial?.thesis ?? "");
  const [risks, setRisks] = useState(asLines(initial?.risks));
  const [catalysts, setCatalysts] = useState(asLines(initial?.catalysts));
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateName(value: string) {
    setName(value);
    if (!initial) setSlug(slugCandidate(value));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const payload = {
      ...(initial ? {} : { locale: "en" }),
      slug,
      name,
      summary,
      thesis,
      risks: risks.split("\n").map((item) => item.trim()).filter(Boolean),
      catalysts: catalysts.trim()
        ? catalysts.split("\n").map((item) => item.trim()).filter(Boolean)
        : null,
      seoTitle: seoTitle.trim() || null,
      seoDescription: seoDescription.trim() || null,
      sourceReferenceIds,
    };

    try {
      const response = await fetch(
        initial ? \`/api/admin/projects/\${initial.id}\` : "/api/admin/projects",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The project could not be saved.");
        return;
      }
      router.replace(\`/admin/projects/\${result.id}\`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel space-y-6 p-6 md:p-8">
      <div>
        <label htmlFor="project-name" className="eyebrow block">PROJECT NAME</label>
        <input id="project-name" required minLength={3} maxLength={140} value={name} onChange={(event) => updateName(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="project-slug" className="eyebrow block">URL SLUG</label>
        <input id="project-slug" required maxLength={180} value={slug} onChange={(event) => setSlug(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm" />
        <p className="muted mt-2 text-xs">/projects/{slug || "project-slug"}</p>
      </div>
      <div>
        <label htmlFor="project-summary" className="eyebrow block">PUBLIC SUMMARY</label>
        <textarea id="project-summary" required minLength={30} maxLength={600} rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6" />
      </div>
      <div>
        <label htmlFor="project-thesis" className="eyebrow block">RESEARCH THESIS</label>
        <textarea id="project-thesis" required minLength={80} maxLength={12000} rows={12} value={thesis} onChange={(event) => setThesis(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-7" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-risks" className="eyebrow block">MATERIAL RISKS · ONE PER LINE</label>
          <textarea id="project-risks" required rows={7} value={risks} onChange={(event) => setRisks(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6" />
        </div>
        <div>
          <label htmlFor="project-catalysts" className="eyebrow block">POTENTIAL CATALYSTS · ONE PER LINE</label>
          <textarea id="project-catalysts" rows={7} value={catalysts} onChange={(event) => setCatalysts(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6" />
        </div>
      </div>
      <div>
        <p className="eyebrow">EVIDENCE</p>
        <h2 className="mt-2 text-base font-semibold">Attach source references</h2>
        {sources.length === 0 ? (
          <p className="muted mt-3 text-xs">No references registered yet. You can save the draft and manage sources separately.</p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {sources.map((source) => (
              <label key={source.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3 text-sm">
                <input type="checkbox" checked={sourceReferenceIds.includes(source.id)} onChange={(event) => setSourceReferenceIds((current) => event.target.checked ? [...current, source.id] : current.filter((id) => id !== source.id))} className="mt-1 accent-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="block font-medium">{source.title}</span>
                  {source.publisher ? <span className="muted mt-1 block text-xs">{source.publisher}</span> : null}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-seo-title" className="eyebrow block">SEO TITLE</label>
          <input id="project-seo-title" maxLength={70} value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm" />
        </div>
        <div>
          <label htmlFor="project-seo-description" className="eyebrow block">SEO DESCRIPTION</label>
          <textarea id="project-seo-description" rows={2} maxLength={160} value={seoDescription} onChange={(event) => setSeoDescription(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-6" />
        </div>
      </div>
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !name.trim() || !slug.trim()} className="rounded-full bg-[var(--accent)] px-7 py-3 text-xs font-bold tracking-wider text-[#0b1713] disabled:opacity-50">
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE DRAFT"}
        </button>
        <span className="muted text-xs">Every save creates an immutable revision. Risk disclosures are required.</span>
      </div>
    </form>
  );
}

export function ProjectUpdateEditor({
  projectTranslationId,
  initial,
}: {
  projectTranslationId: string;
  initial?: { id: string; title: string; body: unknown };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [bodyText, setBodyText] = useState(() => {
    if (!initial?.body || typeof initial.body !== "object" || !("blocks" in initial.body)) return "";
    const blocks = (initial.body as { blocks?: Array<{ content?: Array<{ text?: string; type?: string }> }> }).blocks ?? [];
    return blocks.map((block) => (block.content ?? []).map((node) => node.text ?? "").join("")).join("\n\n");
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const paragraphs = bodyText.trim().split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean);
    if (paragraphs.length === 0) {
      setError("Write at least one paragraph before saving.");
      return;
    }
    const body = {
      schemaVersion: 1,
      blocks: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
    };
    setPending(true);
    try {
      const response = await fetch(
        initial ? \`/api/admin/project-updates/\${initial.id}\` : "/api/admin/project-updates",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(!initial ? { projectTranslationId } : {}),
            title,
            body,
          }),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The project update could not be saved.");
        return;
      }
      router.replace(\`/admin/project-updates/\${result.id}\`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel space-y-6 p-6 md:p-8">
      <div>
        <label htmlFor="project-update-title" className="eyebrow block">UPDATE TITLE</label>
        <input id="project-update-title" required minLength={8} maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm" />
      </div>
      <div>
        <label htmlFor="project-update-body" className="eyebrow block">UPDATE CONTENT</label>
        <textarea id="project-update-body" required rows={14} value={bodyText} onChange={(event) => setBodyText(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[#090d12] px-4 py-3 text-sm leading-7" placeholder="Write the update in paragraphs. Separate paragraphs with a blank line." />
        <p className="muted mt-2 text-xs">The text is stored in the validated rich-text V1 format. HTML and embedded scripts are not accepted.</p>
      </div>
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !title.trim() || !bodyText.trim()} className="rounded-full bg-[var(--accent)] px-7 py-3 text-xs font-bold tracking-wider text-[#0b1713] disabled:opacity-50">
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE UPDATE"}
        </button>
        <span className="muted text-xs">Saving creates an immutable revision.</span>
      </div>
    </form>
  );
}
