"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useState, type FormEvent } from "react";
import { EditorForm, useDraftSlug } from "./editor-form";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { SourceReferenceList } from "./source-reference-list";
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
  const { t } = useAdminTranslator();
  const messages = errors[field];
  if (!messages?.length) return null;
  return <p id={fieldErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.map(t).join(" ")}</p>;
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
  const { t } = useAdminTranslator();
  return (
    <section className="rounded-xl border border-[var(--line)] p-5 md:p-6">
      <p className="eyebrow">{t("EVIDENCE")}</p>
      <h2 className="mt-2 text-base font-semibold">{t(heading)}</h2>
      <p className="muted mt-2 text-xs leading-6">{t(description)}</p>
      {sources.length === 0 && !hasMore ? (
        <p className="muted mt-3 text-xs">{t("No references registered yet. You can save the draft and manage sources separately.")}</p>
      ) : (
        <SourceReferenceList
          sources={sources}
          selectedIds={selectedIds}
          onChange={onChange}
          hasMore={hasMore}
        />
      )}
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
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const { slug, editSlug, suggestSlug } = useDraftSlug(initial?.slug);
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
    if (suggestSlug(value)) clearFieldError("slug");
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
      if (!response.ok || typeof result?.id !== "string" || !result.id.trim()) {
        setError(t(result?.message ?? "The project could not be saved."));
        setFieldErrors(mapApiValidationIssues(result));
        return;
      }
      setDirty(false);
      router.replace(`/admin/projects/${result.id}`);
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <EditorForm onSubmit={submit} pending={pending} error={error} onChange={(event) => {
      if (event.target instanceof HTMLInputElement && event.target.type === "search") return;
      setDirty(true);
    }}>
      <div>
        <label htmlFor="project-name" className="eyebrow block">{t("PROJECT NAME")}</label>
        <input id="project-name" required minLength={3} maxLength={140} value={name} onChange={(event) => updateName(event.target.value)} {...validationProps("name", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="name" errors={fieldErrors} />
      </div>
      <section className="rounded-xl border border-[var(--line)] p-5 md:p-6">
        <p className="eyebrow">{t("PROJECT IDENTITY")}</p>
        <h2 className="mt-2 text-base font-semibold">{t("Classify the project")}</h2>
        <p className="muted mt-2 text-xs leading-6">
          {t("Legacy research profiles stay unclassified until reviewed. A token profile requires a ticker, canonical chain identifier and contract address.")}
        </p>
        <div className="mt-5">
          <label htmlFor="opportunity-type" className="eyebrow block">{t("PROJECT TYPE")}</label>
          <select id="opportunity-type" value={opportunityType} onChange={(event) => { setOpportunityType(event.target.value as OpportunityType); clearFieldError("opportunity.opportunityType"); clearFieldError("opportunity"); }} {...validationProps("opportunity.opportunityType", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="UNCLASSIFIED">{t("Unclassified legacy profile")}</option>
            <option value="TOKEN">{t("Token")}</option>
            <option value="PROTOCOL">{t("Protocol")}</option>
            <option value="PRODUCT">{t("Product")}</option>
            <option value="NARRATIVE">{t("Narrative")}</option>
          </select>
          <FieldError field="opportunity" errors={fieldErrors} />
          <FieldError field="opportunity.opportunityType" errors={fieldErrors} />
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="opportunity-symbol" className="eyebrow block">{t("TICKER / SYMBOL")}</label>
            <input id="opportunity-symbol" dir="ltr" value={symbol} onChange={(event) => { setSymbol(event.target.value.toUpperCase()); clearFieldError("opportunity.symbol"); }} required={opportunityType === "TOKEN"} maxLength={24} placeholder={t("MEME")} {...validationProps("opportunity.symbol", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm uppercase" />
            <FieldError field="opportunity.symbol" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="opportunity-chain" className="eyebrow block">{t("CHAIN IDENTIFIER")}</label>
            <input id="opportunity-chain" dir="ltr" value={chainId} onChange={(event) => { setChainId(event.target.value.toLowerCase()); clearFieldError("opportunity.chainId"); }} required={opportunityType === "TOKEN"} maxLength={64} placeholder={t("eip155:1 / solana:mainnet")} {...validationProps("opportunity.chainId", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
            <FieldError field="opportunity.chainId" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="opportunity-contract" className="eyebrow block">{t("CONTRACT / MINT ADDRESS")}</label>
            <input id="opportunity-contract" dir="ltr" value={contractAddress} onChange={(event) => { setContractAddress(event.target.value); clearFieldError("opportunity.contractAddress"); }} required={opportunityType === "TOKEN"} maxLength={160} placeholder={t("Chain-native address")} {...validationProps("opportunity.contractAddress", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
            <FieldError field="opportunity.contractAddress" errors={fieldErrors} />
          </div>
        </div>
        <div className="mt-6 border-t border-[var(--line)] pt-5">
          <p className="eyebrow">{t("REFERENCE LINKS")}</p>
          <p className="muted mt-2 text-xs">{t("Only add links that have been checked as official. Every URL must use public HTTP or HTTPS and must not contain embedded credentials.")}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="opportunity-website" className="eyebrow block">{t("OFFICIAL WEBSITE")}</label>
              <input id="opportunity-website" dir="ltr" type="url" maxLength={2048} value={websiteUrl} onChange={(event) => { setWebsiteUrl(event.target.value); clearFieldError("opportunity.websiteUrl"); }} placeholder={t("https://")} {...validationProps("opportunity.websiteUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.websiteUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-dex" className="eyebrow block">{t("DEX / TRADING PAGE")}</label>
              <input id="opportunity-dex" dir="ltr" type="url" maxLength={2048} value={dexUrl} onChange={(event) => { setDexUrl(event.target.value); clearFieldError("opportunity.dexUrl"); }} placeholder={t("https://")} {...validationProps("opportunity.dexUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.dexUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-twitter" className="eyebrow block">{t("OFFICIAL X / TWITTER")}</label>
              <input id="opportunity-twitter" dir="ltr" type="url" maxLength={2048} value={twitterUrl} onChange={(event) => { setTwitterUrl(event.target.value); clearFieldError("opportunity.twitterUrl"); }} placeholder={t("https://")} {...validationProps("opportunity.twitterUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.twitterUrl" errors={fieldErrors} />
            </div>
            <div>
              <label htmlFor="opportunity-telegram" className="eyebrow block">{t("OFFICIAL TELEGRAM")}</label>
              <input id="opportunity-telegram" dir="ltr" type="url" maxLength={2048} value={telegramUrl} onChange={(event) => { setTelegramUrl(event.target.value); clearFieldError("opportunity.telegramUrl"); }} placeholder={t("https://")} {...validationProps("opportunity.telegramUrl", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
              <FieldError field="opportunity.telegramUrl" errors={fieldErrors} />
            </div>
          </div>
        </div>
      </section>
      <div>
        <label htmlFor="project-slug" className="eyebrow block">{t("URL SLUG")}</label>
        <input id="project-slug" dir="auto" required maxLength={180} value={slug} onChange={(event) => { editSlug(event.target.value); clearFieldError("slug"); }} {...validationProps("slug", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="slug" errors={fieldErrors} />
        <p className="muted mt-2 text-xs">/projects/{slug || "project-slug"}</p>
      </div>
      <div>
        <label htmlFor="project-summary" className="eyebrow block">{t("PUBLIC SUMMARY")}</label>
        <textarea id="project-summary" required minLength={30} maxLength={600} rows={3} value={summary} onChange={(event) => { setSummary(event.target.value); clearFieldError("summary"); }} {...validationProps("summary", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
        <FieldError field="summary" errors={fieldErrors} />
      </div>
      <div>
        <label htmlFor="project-thesis" className="eyebrow block">{t("PROJECT THESIS")}</label>
        <textarea id="project-thesis" required minLength={80} maxLength={12000} rows={12} value={thesis} onChange={(event) => { setThesis(event.target.value); clearFieldError("thesis"); }} {...validationProps("thesis", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-7" />
        <FieldError field="thesis" errors={fieldErrors} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-risks" className="eyebrow block">{t("MATERIAL RISKS · ONE PER LINE")}</label>
          <textarea id="project-risks" required rows={7} value={risks} onChange={(event) => { setRisks(event.target.value); clearFieldError("risks"); }} {...validationProps("risks", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="risks" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="project-catalysts" className="eyebrow block">{t("POTENTIAL CATALYSTS · ONE PER LINE")}</label>
          <textarea id="project-catalysts" rows={7} value={catalysts} onChange={(event) => { setCatalysts(event.target.value); clearFieldError("catalysts"); }} {...validationProps("catalysts", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="catalysts" errors={fieldErrors} />
        </div>
      </div>
      <SourceReferencePicker
        sources={sources}
        hasMore={sourcesHasMore}
        selectedIds={sourceReferenceIds}
        onChange={(ids) => { setSourceReferenceIds(ids); clearFieldError("sourceReferenceIds"); setDirty(true); }}
        heading="Attach source references"
        description="Select the sources that support this thesis, project identity and material risk disclosures."
      />
      <FieldError field="sourceReferenceIds" errors={fieldErrors} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="project-seo-title" className="eyebrow block">{t("SEO TITLE")}</label>
          <input id="project-seo-title" maxLength={70} value={seoTitle} onChange={(event) => { setSeoTitle(event.target.value); clearFieldError("seoTitle"); }} {...validationProps("seoTitle", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
          <FieldError field="seoTitle" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="project-seo-description" className="eyebrow block">{t("SEO DESCRIPTION")}</label>
          <textarea id="project-seo-description" rows={2} maxLength={160} value={seoDescription} onChange={(event) => { setSeoDescription(event.target.value); clearFieldError("seoDescription"); }} {...validationProps("seoDescription", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
          <FieldError field="seoDescription" errors={fieldErrors} />
        </div>
      </div>
      {dirty ? <p role="status" className="muted text-xs">{t(initial ? "Unsaved changes. Your project is not saved until you choose Save draft." : "Unsaved changes. Your project is not saved until you choose Create draft.")}</p> : null}
      {error ? <p role="alert" tabIndex={-1} className="text-sm text-[var(--danger)]">{error}</p> : null}
      <FieldError field="_form" errors={fieldErrors} />
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !name.trim() || !slug.trim()} className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? t("SAVING…") : initial ? t("SAVE DRAFT") : t("CREATE DRAFT")}
        </button>
        <span className="muted text-xs">{t("Every save creates an immutable revision. Risk disclosures are required.")}</span>
      </div>
    </EditorForm>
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
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [blocks, setBlocks] = useState<RichTextBlock[]>(() =>
    getRichTextBlocks(initial?.body, "Write the project update here."),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useUnsavedChanges();

  function clearUpdateFieldError(field: string) {
    setError(null);
    setFieldErrors((current) => {
      if (!current[field] && !current._form) return current;
      const next = { ...current };
      delete next[field];
      delete next._form;
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setFieldErrors({});
    const parsedBody = richTextDocumentSchema.safeParse({
      schemaVersion: 1,
      blocks,
    });
    if (!parsedBody.success) {
      const message = parsedBody.error.issues[0]?.message ?? "Review the update content blocks before saving.";
      setError(t(message));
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
      if (!response.ok || typeof result?.id !== "string" || !result.id.trim()) {
        setError(t(result?.message ?? "The project update could not be saved."));
        setFieldErrors(mapApiValidationIssues(result));
        return;
      }
      setDirty(false);
      router.replace(`/admin/project-updates/${result.id}`);
      router.refresh();
    } catch {
      setError(t("Network error. Please try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <EditorForm onSubmit={submit} pending={pending} error={error}>
      <div>
        <label htmlFor="project-update-title" className="eyebrow block">{t("UPDATE TITLE")}</label>
        <input id="project-update-title" required minLength={8} maxLength={180} value={title} onChange={(event) => { setTitle(event.target.value); clearUpdateFieldError("title"); setDirty(true); }} {...validationProps("title", fieldErrors)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <FieldError field="title" errors={fieldErrors} />
      </div>
      <div
        role="group"
        aria-label={t("Project update content")}
        aria-describedby={fieldErrors.body?.length ? fieldErrorId("body") : undefined}
      >
        <RichTextBlockEditor
          blocks={blocks}
          onChange={(next) => {
            setBlocks(next);
            clearUpdateFieldError("body");
            setDirty(true);
          }}
          contentLabel="Project update"
          heading="Build the update"
          description="Use the same safe content blocks as Articles. Attach source evidence that directly supports this dated update."
          previewTitle={title}
        />
        <FieldError field="body" errors={fieldErrors} />
      </div>
      <div
        role="group"
        aria-label={t("Project update source references")}
        aria-describedby={fieldErrors.sourceReferenceIds?.length ? fieldErrorId("sourceReferenceIds") : undefined}
      >
        <SourceReferencePicker
          sources={sources}
          hasMore={sourcesHasMore}
          selectedIds={sourceReferenceIds}
          onChange={(ids) => { setSourceReferenceIds(ids); clearUpdateFieldError("sourceReferenceIds"); setDirty(true); }}
          heading="Attach sources for this update"
          description="Select references that directly support the facts and figures in this update. At least one source is required before review."
        />
        <FieldError field="sourceReferenceIds" errors={fieldErrors} />
      </div>
      {dirty ? <p role="status" className="muted text-xs">{t("Unsaved changes. Your edits are not saved until you choose Save draft.")}</p> : null}
      {error ? <p role="alert" tabIndex={-1} className="text-sm text-[var(--danger)]">{error}</p> : null}
      <FieldError field="_form" errors={fieldErrors} />
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || !title.trim()} className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? t("SAVING…") : initial ? t("SAVE DRAFT") : t("CREATE UPDATE")}
        </button>
        <span className="muted text-xs">{t("Saving creates an immutable revision. Before following a link away or refreshing/closing this page, you will be asked to confirm.")}</span>
      </div>
    </EditorForm>
  );
}
