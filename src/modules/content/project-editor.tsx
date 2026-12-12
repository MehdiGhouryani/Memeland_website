"use client";

import { useState, type FormEvent } from "react";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { useRouter } from "next/navigation";
import { richTextDocumentSchema, type RichTextBlock } from "./contracts";
import { RichTextBlockEditor, getRichTextBlocks } from "./rich-text-block-editor";

type SourceReference = {
  id: string;
  title: string;
  publisher: string | null;
};

type OpportunityType = "UNCLASSIFIED" | "TOKEN" | "PROTOCOL" | "PRODUCT" | "NARRATIVE";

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
  opportunity: {
    opportunityType: OpportunityType;
    symbol: string | null;
    chainId: string | null;
    contractAddress: string | null;
    dexUrl: string | null;
    websiteUrl: string | null;
    twitterUrl: string | null;
    telegramUrl: string | null;
  };
};

function slugCandidate(value: string) {
  return value.normalize("NFC").trim().toLowerCase().replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, "");
}

function asLines(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").join("\n") : "";
}

type FieldErrors = Record<string, string[]>;

function mapApiValidationIssues(value: unknown): FieldErrors {
  if (!value || typeof value !== "object" || !("issues" in value) || !Array.isArray(value.issues)) return {};
  const errors: FieldErrors = {};
  for (const issue of value.issues) {
    if (!issue || typeof issue !== "object" || !("message" in issue) || typeof issue.message !== "string") continue;
    const path = "path" in issue && Array.isArray(issue.path) ? issue.path : [];
    const field = path[0] === "opportunity" && typeof path[1] === "string"
      ? `opportunity.${path[1]}`
      : typeof path[0] === "string" ? path[0] : "_form";
    (errors[field] ??= []).push(issue.message);
  }
  return errors;
}

function fieldErrorId(field: string) {
  return `project-field-error-${field.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replaceAll(".", "-")}`;
}

function validationProps(field: string, errors: FieldErrors) {
  return errors[field]?.length
    ? { "aria-invalid": true as const, "aria-describedby": fieldErrorId(field) }
    : {};
}

function FieldError({ field, errors }: { field: string; errors: FieldErrors }) {
  const messages = errors[field];
  if (!messages?.length) return null;
  return <p id={fieldErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.join(" ")}</p>;
}

function isSourceReference(value: unknown): value is SourceReference {
  if (!value || typeof value !== "object") return false;
  const source = value as Partial<SourceReference>;
  return typeof source.id === "string" && typeof source.title === "string" &&
    (source.publisher === null || typeof source.publisher === "string");
}

function SourceReferencePicker({
  sources,
  hasMore,
  selectedIds,
  onChange,
  heading,
  description,
}: {
  sources: SourceReference[];
  hasMore: boolean;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  heading: string;
  description: string;
}) {
  const [availableSources, setAvailableSources] = useState(sources);
  const [page, setPage] = useState(1);
  const [hasMoreSources, setHasMoreSources] = useState(hasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function loadMore() {
    if (loadingMore || !hasMoreSources) return;
    setLoadingMore(true);
    setLoadError(null);
    const nextPage = page + 1;
    try {
      const response = await fetch(`/api/admin/sources?page=${nextPage}&pageSize=50`);
      const result = await response.json().catch(() => null);
      if (!response.ok || !result || !Array.isArray(result.items)) {
        throw new Error(result?.message ?? "Additional source references could not be loaded.");
      }
      const nextSources = (result.items as unknown[]).filter(isSourceReference);
      setAvailableSources((current) => {
        const knownIds = new Set(current.map((source) => source.id));
        return [...current, ...nextSources.filter((source) => !knownIds.has(source.id))];
      });
      setPage(typeof result.page === "number" && Number.isSafeInteger(result.page) ? result.page : nextPage);
      setHasMoreSources(result.hasMore === true);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Additional source references could not be loaded.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="rounded-xl border border-[var(--line)] p-5 md:p-6">
      <p className="eyebrow">EVIDENCE</p>
      <h2 className="mt-2 text-base font-semibold">{heading}</h2>
      <p className="muted mt-2 text-xs leading-6">{description}</p>
      {availableSources.length === 0 ? (
        <p className="muted mt-3 text-xs">No references registered yet. You can save the draft and manage sources separately.</p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {availableSources.map((source) => (
            <label key={source.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3 text-sm">
              <input
                type="checkbox"
                checked={selectedIds.includes(source.id)}
                onChange={(event) => onChange(event.target.checked
                  ? [...selectedIds, source.id]
                  : selectedIds.filter((id) => id !== source.id))}
                className="mt-1 accent-[var(--accent)]"
              />
              <span className="min-w-0">
                <span className="block font-medium">{source.title}</span>
                {source.publisher ? <span className="muted mt-1 block text-xs">{source.publisher}</span> : null}
              </span>
            </label>
          ))}
        </div>
      )}
      <p className={selectedIds.length > 0 ? "mt-4 text-xs text-[var(--accent)]" : "muted mt-4 text-xs"}>
        {selectedIds.length} source{selectedIds.length === 1 ? "" : "s"} selected
      </p>
      {hasMoreSources ? (
        <button type="button" disabled={loadingMore} onClick={() => void loadMore()}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50">
          {loadingMore ? "LOADING SOURCES…" : "LOAD MORE SOURCES"}
        </button>
      ) : null}
      {loadError ? <p role="alert" className="mt-3 text-xs text-[var(--danger)]">{loadError}</p> : null}
    </section>
  );
}

export function ProjectEditor({
  sources,
  sourcesHasMore = false,
  initial,
}: {
  sources: SourceReference[];
  sourcesHasMore?: boolean;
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
  const [opportunityType, setOpportunityType] = useState<OpportunityType>(initial?.opportunity.opportunityType ?? "UNCLASSIFIED");
  const [symbol, setSymbol] = useState(initial?.opportunity.symbol ?? "");
  const [chainId, setChainId] = useState(initial?.opportunity.chainId ?? "");
  const [contractAddress, setContractAddress] = useState(initial?.opportunity.contractAddress ?? "");
  const [dexUrl, setDexUrl] = useState(initial?.opportunity.dexUrl ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(initial?.opportunity.websiteUrl ?? "");
  const [twitterUrl, setTwitterUrl] = useState(initial?.opportunity.twitterUrl ?? "");
  const [telegramUrl, setTelegramUrl] = useState(initial?.opportunity.telegramUrl ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useUnsavedChanges();

  function clearFieldError(field: string) {
    setError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateName(value: string) {
    setName(value);
    clearFieldError("name");
    if (!initial) {
      setSlug(slugCandidate(value));
      clearFieldError("slug");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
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
      opportunity: {
        opportunityType,
        symbol: symbol.trim() ? symbol.trim().toUpperCase() : null,
        chainId: chainId.trim() ? chainId.trim().toLowerCase() : null,
        contractAddress: contractAddress.trim() || null,
        dexUrl: dexUrl.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        twitterUrl: twitterUrl.trim() || null,
        telegramUrl: telegramUrl.trim() || null,
      },
    };

    try {
      const response = await fetch(
        initial ? `/api/admin/projects/${initial.id}` : "/api/admin/projects",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The project could not be saved.");
        setFieldErrors(mapApiValidationIssues(result));
        return;
      }
      setDirty(false);
      router.replace(`/admin/projects/${result.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} onChange={() => setDirty(true)} className="panel space-y-6 p-6 md:p-8">
      <div>
        <label htmlFor="project-name" className="eyebrow block">PROJECT NAME</label>
        <input id="project-name" required minLength={3} maxLength={140} value={name} onChange={(event) => updateName(event.target.value)} {...validationProps("name", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="name" errors={fieldErrors} />
      </div>
      <section className="rounded-xl border border-[var(--line)] p-5 md:p-6">
        <p className="eyebrow">OPPORTUNITY IDENTITY</p>
        <h2 className="mt-2 text-base font-semibold">Classify the opportunity</h2>
        <p className="muted mt-2 text-xs leading-6">
          Legacy research profiles stay unclassified until reviewed. A token profile requires a ticker, canonical chain identifier and contract address.
        </p>
        <div className="mt-5">
          <label htmlFor="opportunity-type" className="eyebrow block">OPPORTUNITY TYPE</label>
          <select id="opportunity-type" value={opportunityType} onChange={(event) => { setOpportunityType(event.target.value as OpportunityType); clearFieldError("opportunity.opportunityType"); clearFieldError("opportunity"); }} {...validationProps("opportunity.opportunityType", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="UNCLASSIFIED">Unclassified legacy profile</option>
            <option value="TOKEN">Token</option>
            <option value="PROTOCOL">Protocol</option>
            <option value="PRODUCT">Product</option>
            <option value="NARRATIVE">Narrative</option>
          </select>
          <FieldError field="opportunity" errors={fieldErrors} />
          <FieldError field="opportunity.opportunityType" errors={fieldErrors} />
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="opportunity-symbol" className="eyebrow block">TICKER / SYMBOL</label>
            <input id="opportunity-symbol" value={symbol} onChange={(event) => { setSymbol(event.target.value.toUpperCase()); clearFieldError("opportunity.symbol"); }} required={opportunityType === "TOKEN"} maxLength={24} placeholder="MEME" {...validationProps("opportunity.symbol", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm uppercase" />
            <FieldError field="opportunity.symbol" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="opportunity-chain" className="eyebrow block">CHAIN IDENTIFIER</label>
            <input id="opportunity-chain" value={chainId} onChange={(event) => { setChainId(event.target.value.toLowerCase()); clearFieldError("opportunity.chainId"); }} required={opportunityType === "TOKEN"} maxLength={64} placeholder="eip155:1 / solana:mainnet" {...validationProps("opportunity.chainId", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
            <FieldError field="opportunity.chainId" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="opportunity-contract" className="eyebrow block">CONTRACT / MINT ADDRESS</label>
            <input id="opportunity-contract" value={contractAddress} onChange={(event) => { setContractAddress(event.target.value); clearFieldError("opportunity.contractAddress"); }} required={opportunityType === "TOKEN"} maxLength={160} placeholder="Chain-native address" {...validationProps("opportunity.contractAddress", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
            <FieldError field="opportunity.contractAddress" errors={fieldErrors} />
          </div>
        </div>
        <div className="mt-6 border-t border-[var(--line)] pt-5">
          <p className="eyebrow">REFERENCE LINKS</p>
          <p className="muted mt-2 text-xs">Only add links that have been checked as official. Every URL must use public HTTP or HTTPS and must not contain embedded credentials.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="opportunity-website" className="eyebrow block">OFFICIAL WEBSITE</label>
              <input id="opportunity-website" type="url" maxLength={2048} value={websiteUrl} onChange={(event) => { setWebsiteUrl(event.target.value); clearFieldError("opportunity.websiteUrl"); }} placeholder="https://" {...validationProps("opportunity.websiteUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.websiteUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-dex" className="eyebrow block">DEX / TRADING PAGE</label>
              <input id="opportunity-dex" type="url" maxLength={2048} value={dexUrl} onChange={(event) => { setDexUrl(event.target.value); clearFieldError("opportunity.dexUrl"); }} placeholder="https://" {...validationProps("opportunity.dexUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.dexUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-twitter" className="eyebrow block">OFFICIAL X / TWITTER</label>
              <input id="opportunity-twitter" type="url" maxLength={2048} value={twitterUrl} onChange={(event) => { setTwitterUrl(event.target.value); clearFieldError("opportunity.twitterUrl"); }} placeholder="https://" {...validationProps("opportunity.twitterUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.twitterUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-telegram" className="eyebrow block">OFFICIAL TELEGRAM</label>
              <input id="opportunity-telegram" type="url" maxLength={2048} value={telegramUrl} onChange={(event) => { setTelegramUrl(event.target.value); clearFieldError("opportunity.telegramUrl"); }} placeholder="https://" {...validationProps("opportunity.telegramUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.telegramUrl" errors={fieldErrors} />
            </div>
          </div>
        </div>
      </section>
      <div>
        <label htmlFor="project-slug" className="eyebrow block">URL SLUG</label>
        <input id="project-slug" required maxLength={180} value={slug} onChange={(event) => { setSlug(event.target.value); clearFieldError("slug"); }} {...validationProps("slug", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="slug" errors={fieldErrors} />
        <p className="muted mt-2 text-xs">/projects/{slug || "project-slug"}</p>
      </div>
      <div>
        <label htmlFor="project-summary" className="eyebrow block">PUBLIC SUMMARY</label>
        <textarea id="project-summary" required minLength={30} maxLength={600} rows={3} value={summary} onChange={(event) => { setSummary(event.target.value); clearFieldError("summary"); }} {...validationProps("summary", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
        <FieldError field="summary" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="project-thesis" className="eyebrow block">OPPORTUNITY THESIS</label>
        <textarea id="project-thesis" required minLength={80} maxLength={12000} rows={12} value={thesis} onChange={(event) => { setThesis(event.target.value); clearFieldError("thesis"); }} {...validationProps("thesis", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-7" />
        <FieldError field="thesis" errors={fieldErrors} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-risks" className="eyebrow block">MATERIAL RISKS · ONE PER LINE</label>
          <textarea id="project-risks" required rows={7} value={risks} onChange={(event) => { setRisks(event.target.value); clearFieldError("risks"); }} {...validationProps("risks", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="risks" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="project-catalysts" className="eyebrow block">POTENTIAL CATALYSTS · ONE PER LINE</label>
          <textarea id="project-catalysts" rows={7} value={catalysts} onChange={(event) => { setCatalysts(event.target.value); clearFieldError("catalysts"); }} {...validationProps("catalysts", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="catalysts" errors={fieldErrors} />
        </div>
      </div>
      <SourceReferencePicker
        sources={sources}
        hasMore={sourcesHasMore}
        selectedIds={sourceReferenceIds}
        onChange={(ids) => { setSourceReferenceIds(ids); clearFieldError("sourceReferenceIds"); }}
        heading="Attach source references"
        description="Select the sources that support this thesis, project identity and material risk disclosures."
      />
      <FieldError field="sourceReferenceIds" errors={fieldErrors} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-seo-title" className="eyebrow block">SEO TITLE</label>
          <input id="project-seo-title" maxLength={70} value={seoTitle} onChange={(event) => { setSeoTitle(event.target.value); clearFieldError("seoTitle"); }} {...validationProps("seoTitle", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
          <FieldError field="seoTitle" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="project-seo-description" className="eyebrow block">SEO DESCRIPTION</label>
          <textarea id="project-seo-description" rows={2} maxLength={160} value={seoDescription} onChange={(event) => { setSeoDescription(event.target.value); clearFieldError("seoDescription"); }} {...validationProps("seoDescription", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="seoDescription" errors={fieldErrors} />
        </div>
      </div>
      {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your project is not saved until you choose {initial ? "Save draft" : "Create draft"}.</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      <FieldError field="_form" errors={fieldErrors} />
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !name.trim() || !slug.trim()} className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE DRAFT"}
        </button>
        <span className="muted text-xs">Every save creates an immutable revision. Risk disclosures are required.</span>
      </div>
    </form>
  );
}

export function ProjectUpdateEditor({
  projectTranslationId,
  sources,
  sourcesHasMore = false,
  initial,
}: {
  projectTranslationId: string;
  sources: SourceReference[];
  sourcesHasMore?: boolean;
  initial?: { id: string; title: string; body: unknown; sourceReferenceIds: string[] };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [blocks, setBlocks] = useState<RichTextBlock[]>(() =>
    getRichTextBlocks(initial?.body, "Write the opportunity update here."),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useUnsavedChanges();

  function clearUpdateFieldError(field: string) {
    setError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const parsedBody = richTextDocumentSchema.safeParse({
      schemaVersion: 1,
      blocks,
    });
    if (!parsedBody.success) {
      const message = parsedBody.error.issues[0]?.message ?? "Review the update content blocks before saving.";
      setError(message);
      setFieldErrors({ body: [message] });
      return;
    }
    setPending(true);
    try {
      const response = await fetch(
        initial ? `/api/admin/project-updates/${initial.id}` : "/api/admin/project-updates",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(!initial ? { projectTranslationId } : {}),
            title,
            body: parsedBody.data,
            sourceReferenceIds,
          }),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The project update could not be saved.");
        setFieldErrors(mapApiValidationIssues(result));
        return;
      }
      setDirty(false);
      router.replace(`/admin/project-updates/${result.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="panel space-y-6 p-6 md:p-8">
      <div>
        <label htmlFor="project-update-title" className="eyebrow block">UPDATE TITLE</label>
        <input id="project-update-title" required minLength={8} maxLength={180} value={title} onChange={(event) => { setTitle(event.target.value); clearUpdateFieldError("title"); setDirty(true); }} {...validationProps("title", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="title" errors={fieldErrors} />
      </div>
      <div>
        <RichTextBlockEditor
          blocks={blocks}
          onChange={(next) => {
            setBlocks(next);
            clearUpdateFieldError("body");
            setDirty(true);
          }}
          contentLabel="Opportunity update"
          heading="Build the update"
          description="Use the same safe content blocks as Articles. Attach source evidence that directly supports this dated update."
          previewTitle={title}
        />
        <FieldError field="body" errors={fieldErrors} />
      </div>
      <SourceReferencePicker
        sources={sources}
        hasMore={sourcesHasMore}
        selectedIds={sourceReferenceIds}
        onChange={(ids) => { setSourceReferenceIds(ids); clearUpdateFieldError("sourceReferenceIds"); setDirty(true); }}
        heading="Attach sources for this update"
        description="Select references that directly support the facts and figures in this update. At least one source is required before review."
      />
      <FieldError field="sourceReferenceIds" errors={fieldErrors} />
      {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your edits are not saved until you choose Save draft.</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      <FieldError field="_form" errors={fieldErrors} />
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !title.trim()} className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE UPDATE"}
        </button>
        <span className="muted text-xs">Saving creates an immutable revision. Unsaved changes are protected when leaving this page.</span>
      </div>
    </form>
  );
}
