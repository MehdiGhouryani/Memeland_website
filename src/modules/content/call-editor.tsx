"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type SourceReference = { id: string; title: string; publisher: string | null };
type AvailableOpportunity = {
  projectId: string;
  name: string;
  symbol: string | null;
  chainId: string | null;
  contractAddress: string | null;
};
type CallVisibility = "PUBLIC" | "ALPHA_PLUS";
type InitialCall = {
  id: string;
  projectId: string;
  setupNumber: number;
  slug: string;
  deliveryType: "COMMUNITY_CALL" | "PERSONAL_ANALYSIS";
  horizon: "SHORT_TERM" | "MID_TERM";
  visibility: CallVisibility;
  title: string;
  thesis: string;
  entryMin: string;
  entryMax: string | null;
  quoteSymbol: string;
  targetLevels: unknown;
  invalidationPrice: string | null;
  invalidationRule: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
  sourceReferenceIds: string[];
};

function slugCandidate(value: string) {
  return value.normalize("NFC").trim().toLowerCase()
    .replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, "");
}

function targetLines(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || !("price" in item)) return [];
    const label = "label" in item && typeof item.label === "string" ? item.label : "Target";
    const price = typeof item.price === "string" ? item.price : "";
    return price ? [`${label}|${price}`] : [];
  }).join("\n");
}

function parseTargets(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
    const separator = line.indexOf("|");
    if (separator < 0) return { label: `TP${index + 1}`, price: line };
    return {
      label: line.slice(0, separator).trim(),
      price: line.slice(separator + 1).trim(),
    };
  });
}

type CallField =
  | "projectId" | "setupNumber" | "slug" | "deliveryType" | "horizon" | "visibility"
  | "title" | "thesis" | "entryMin" | "entryMax" | "quoteSymbol" | "targetLevels"
  | "invalidationPrice" | "invalidationRule" | "riskLevel" | "sourceReferenceIds" | "_form";
type CallFieldErrors = Partial<Record<CallField, string[]>>;
const callFields = new Set<string>([
  "projectId", "setupNumber", "slug", "deliveryType", "horizon", "visibility",
  "title", "thesis", "entryMin", "entryMax", "quoteSymbol", "targetLevels",
  "invalidationPrice", "invalidationRule", "riskLevel", "sourceReferenceIds",
]);

function mapCallValidationIssues(value: unknown): CallFieldErrors {
  if (!value || typeof value !== "object" || !("issues" in value) || !Array.isArray(value.issues)) return {};
  const errors: CallFieldErrors = {};
  for (const issue of value.issues) {
    if (!issue || typeof issue !== "object" || !("message" in issue) || typeof issue.message !== "string") continue;
    const path = "path" in issue && Array.isArray(issue.path) ? issue.path : [];
    const candidate = path[0];
    const field: CallField = typeof candidate === "string" && callFields.has(candidate)
      ? candidate as CallField
      : "_form";
    (errors[field] ??= []).push(issue.message);
  }
  return errors;
}

function callFieldErrorId(field: CallField) {
  return `call-field-error-${field}`;
}

function callValidationProps(field: CallField, errors: CallFieldErrors) {
  return errors[field]?.length
    ? { "aria-invalid": true as const, "aria-describedby": callFieldErrorId(field) }
    : {};
}

function CallFieldError({ field, errors }: { field: CallField; errors: CallFieldErrors }) {
  const messages = errors[field];
  if (!messages?.length) return null;
  return <p id={callFieldErrorId(field)} className="mt-1 text-xs leading-5 text-[var(--danger)]">{messages.join(" ")}</p>;
}

export function CallEditor({
  opportunities,
  sources,
  initial,
  allowAlphaPlus,
  initialProjectId,
}: {
  opportunities: AvailableOpportunity[];
  sources: SourceReference[];
  initial?: InitialCall;
  allowAlphaPlus: boolean;
  initialProjectId?: string;
}) {
  const router = useRouter();
  const [projectId, setProjectId] = useState(
    initial?.projectId ??
    (opportunities.some((item) => item.projectId === initialProjectId) ? initialProjectId : undefined) ??
    opportunities[0]?.projectId ??
    "",
  );
  const [setupNumber, setSetupNumber] = useState(String(initial?.setupNumber ?? 1));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [deliveryType, setDeliveryType] = useState<InitialCall["deliveryType"]>(initial?.deliveryType ?? "COMMUNITY_CALL");
  const [horizon, setHorizon] = useState<InitialCall["horizon"]>(initial?.horizon ?? "SHORT_TERM");
  const [visibility, setVisibility] = useState<CallVisibility>(initial?.visibility ?? "PUBLIC");
  const [thesis, setThesis] = useState(initial?.thesis ?? "");
  const [entryMin, setEntryMin] = useState(initial?.entryMin ?? "");
  const [entryMax, setEntryMax] = useState(initial?.entryMax ?? "");
  const [quoteSymbol, setQuoteSymbol] = useState(initial?.quoteSymbol === "UNSPECIFIED" ? "" : initial?.quoteSymbol ?? "");
  const [targets, setTargets] = useState(targetLines(initial?.targetLevels));
  const [invalidationPrice, setInvalidationPrice] = useState(initial?.invalidationPrice ?? "");
  const [invalidationRule, setInvalidationRule] = useState(
    initial?.invalidationRule.startsWith("REVIEW REQUIRED:") ? "" : initial?.invalidationRule ?? "",
  );
  const [riskLevel, setRiskLevel] = useState<InitialCall["riskLevel"]>(initial?.riskLevel ?? "HIGH");
  const [sourceReferenceIds, setSourceReferenceIds] = useState<string[]>(initial?.sourceReferenceIds ?? []);
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CallFieldErrors>({});

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  function clearFieldError(field: CallField) {
    setError(null);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function updateField<T>(field: CallField, setter: (value: T) => void, value: T) {
    setter(value);
    clearFieldError(field);
    setDirty(true);
  }

  function updateTitle(value: string) {
    updateField("title", setTitle, value);
    if (!initial) updateField("slug", setSlug, slugCandidate(value));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    const payload = {
      ...(!initial ? { projectId, setupNumber } : {}),
      slug,
      deliveryType,
      horizon,
      visibility,
      title,
      thesis,
      entryMin: entryMin.trim(),
      entryMax: entryMax.trim() || null,
      quoteSymbol: quoteSymbol.trim().toUpperCase(),
      targetLevels: parseTargets(targets),
      invalidationPrice: invalidationPrice.trim() || null,
      invalidationRule: invalidationRule.trim(),
      riskLevel,
      sourceReferenceIds,
    };
    try {
      const response = await fetch(
        initial ? `/api/admin/calls/${initial.id}` : "/api/admin/calls",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The call could not be saved.");
        setFieldErrors(mapCallValidationIssues(result));
        return;
      }
      setDirty(false);
      router.replace(`/admin/calls/${result.id}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="panel space-y-6 p-6 md:p-8">
      {!initial ? (
        <div>
          <label htmlFor="call-opportunity" className="eyebrow block">TOKEN OPPORTUNITY</label>
          <select id="call-opportunity" required value={projectId} {...callValidationProps("projectId", fieldErrors)} onChange={(event) => updateField("projectId", setProjectId, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="">Select a verified token opportunity</option>
            {opportunities.map((item) => (
              <option key={item.projectId} value={item.projectId}>
                {item.symbol ? `${item.symbol} · ` : ""}{item.name} · {item.chainId}
              </option>
            ))}
          </select>
          <CallFieldError field="projectId" errors={fieldErrors} />
          {opportunities.length === 0 ? <p className="muted mt-2 text-xs">Publish a verified TOKEN opportunity before creating a trading call.</p> : null}
          <div className="mt-4">
            <label htmlFor="call-setup-number" className="eyebrow block">SETUP NUMBER</label>
            <input id="call-setup-number" required type="number" min={1} max={10000} step={1} value={setupNumber} {...callValidationProps("setupNumber", fieldErrors)} onChange={(event) => updateField("setupNumber", setSetupNumber, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
            <CallFieldError field="setupNumber" errors={fieldErrors} />
            <p className="muted mt-1 text-[10px]">Each opportunity can have multiple independent setups.</p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--line)] p-4">
          <p className="eyebrow">OPPORTUNITY / SETUP</p>
          <p className="mt-2 text-sm font-semibold">Setup #{initial.setupNumber}</p>
          <p className="muted mt-1 text-xs">{opportunities.find((item) => item.projectId === initial.projectId)?.name ?? "Linked token opportunity"}</p>
        </div>
      )}

      <div>
        <label htmlFor="call-title" className="eyebrow block">CALL TITLE</label>
        <input id="call-title" required minLength={8} maxLength={180} value={title} {...callValidationProps("title", fieldErrors)} onChange={(event) => updateTitle(event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
      </div>
      <CallFieldError field="title" errors={fieldErrors} />
      <div>
        <label htmlFor="call-slug" className="eyebrow block">PUBLIC URL SLUG</label>
        <input id="call-slug" required value={slug} {...callValidationProps("slug", fieldErrors)} onChange={(event) => updateField("slug", setSlug, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
        <CallFieldError field="slug" errors={fieldErrors} />
        <p className="muted mt-2 text-xs">/calls/{slug || "call-slug"}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <label htmlFor="call-delivery" className="eyebrow block">DELIVERY TYPE</label>
          <select id="call-delivery" value={deliveryType} {...callValidationProps("deliveryType", fieldErrors)} onChange={(event) => updateField("deliveryType", setDeliveryType, event.target.value as InitialCall["deliveryType"])} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="COMMUNITY_CALL">Community call</option>
            <option value="PERSONAL_ANALYSIS">Personal analysis</option>
          </select>
          <CallFieldError field="deliveryType" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="call-horizon" className="eyebrow block">TRADING HORIZON</label>
          <select id="call-horizon" value={horizon} {...callValidationProps("horizon", fieldErrors)} onChange={(event) => updateField("horizon", setHorizon, event.target.value as InitialCall["horizon"])} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="SHORT_TERM">Short-term</option>
            <option value="MID_TERM">Mid-term</option>
          </select>
          <CallFieldError field="horizon" errors={fieldErrors} />
        </div>
        <div>
          <label htmlFor="call-risk" className="eyebrow block">RISK LEVEL</label>
          <select id="call-risk" value={riskLevel} {...callValidationProps("riskLevel", fieldErrors)} onChange={(event) => updateField("riskLevel", setRiskLevel, event.target.value as InitialCall["riskLevel"])} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm">
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="EXTREME">Extreme</option>
          </select>
          <CallFieldError field="riskLevel" errors={fieldErrors} />
        </div>
      </div>

      <div>
        <label htmlFor="call-visibility" className="eyebrow block">AUDIENCE VISIBILITY</label>
        <select id="call-visibility" disabled={!allowAlphaPlus} value={visibility} {...callValidationProps("visibility", fieldErrors)} onChange={(event) => updateField("visibility", setVisibility, event.target.value as CallVisibility)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm disabled:opacity-60">
          <option value="PUBLIC">Public</option>
          {allowAlphaPlus ? <option value="ALPHA_PLUS">Alpha Plus</option> : null}
        </select>
        <CallFieldError field="visibility" errors={fieldErrors} />
        <p className="muted mt-2 text-xs">Alpha Plus calls are excluded from public pages, search data and sitemap. Only an OWNER may assign this visibility.</p>
      </div>

      <div>
        <label htmlFor="call-thesis" className="eyebrow block">ORIGINAL SETUP THESIS</label>
        <textarea id="call-thesis" required minLength={40} maxLength={12000} rows={8} value={thesis} {...callValidationProps("thesis", fieldErrors)} onChange={(event) => updateField("thesis", setThesis, event.target.value)} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-7" />
      </div>

      <CallFieldError field="thesis" errors={fieldErrors} />
      <section className="rounded-xl border border-[var(--line)] p-5 md:p-6">
        <p className="eyebrow">PRICE PLAN</p>
        <p className="muted mt-2 text-xs">Every price is denominated in the quote asset below. Values are stored as canonical decimal strings and never converted to floating-point numbers.</p>
        <div className="mt-5 max-w-sm">
          <label htmlFor="call-quote-symbol" className="eyebrow block">QUOTE ASSET SYMBOL</label>
          <input id="call-quote-symbol" required minLength={2} maxLength={24} value={quoteSymbol} {...callValidationProps("quoteSymbol", fieldErrors)} onChange={(event) => updateField("quoteSymbol", setQuoteSymbol, event.target.value.toUpperCase())} placeholder="USDC / SOL / ETH" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 font-mono text-sm uppercase" />
          <CallFieldError field="quoteSymbol" errors={fieldErrors} />
          <p className="muted mt-2 text-[10px]">Example: 0.0000123 USDC per token, or 0.0000123 SOL per token.</p>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="call-entry-min" className="eyebrow block">ENTRY MIN · {quoteSymbol || "QUOTE"}</label>
            <input id="call-entry-min" required value={entryMin} {...callValidationProps("entryMin", fieldErrors)} onChange={(event) => updateField("entryMin", setEntryMin, event.target.value)} inputMode="decimal" placeholder="0.0000123" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 font-mono text-sm" />
            <CallFieldError field="entryMin" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="call-entry-max" className="eyebrow block">ENTRY MAX · {quoteSymbol || "QUOTE"} · OPTIONAL</label>
            <input id="call-entry-max" value={entryMax} {...callValidationProps("entryMax", fieldErrors)} onChange={(event) => updateField("entryMax", setEntryMax, event.target.value)} inputMode="decimal" placeholder="0.0000145" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 font-mono text-sm" />
            <CallFieldError field="entryMax" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="call-targets" className="eyebrow block">TARGETS · {quoteSymbol || "QUOTE"} · LABEL|PRICE PER LINE</label>
            <textarea id="call-targets" required rows={5} value={targets} {...callValidationProps("targetLevels", fieldErrors)} onChange={(event) => updateField("targetLevels", setTargets, event.target.value)} placeholder={"TP1|0.00002\nTP2|0.00003"} className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 font-mono text-sm leading-6" />
            <CallFieldError field="targetLevels" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="call-invalidation" className="eyebrow block">INVALIDATION PRICE · {quoteSymbol || "QUOTE"} · OPTIONAL</label>
            <input id="call-invalidation" value={invalidationPrice} {...callValidationProps("invalidationPrice", fieldErrors)} onChange={(event) => updateField("invalidationPrice", setInvalidationPrice, event.target.value)} inputMode="decimal" placeholder="0.000009" className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 font-mono text-sm" />
            <CallFieldError field="invalidationPrice" errors={fieldErrors} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="call-invalidation-rule" className="eyebrow block">INVALIDATION CONDITION · REQUIRED</label>
            <textarea id="call-invalidation-rule" required minLength={20} maxLength={2000} rows={4} value={invalidationRule} {...callValidationProps("invalidationRule", fieldErrors)} onChange={(event) => updateField("invalidationRule", setInvalidationRule, event.target.value)} placeholder="Example: A 15-minute close below the prior range low invalidates this setup; re-evaluate only after a reclaim with confirmed liquidity." className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm leading-6" />
            <CallFieldError field="invalidationRule" errors={fieldErrors} />
            <p className="muted mt-2 text-xs">Explain what observation invalidates the original thesis, even when no fixed stop price is set.</p>
          </div>
        </div>
      </section>

      <section>
        <p className="eyebrow">SOURCE EVIDENCE</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {sources.map((source) => (
            <label key={source.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3 text-sm">
              <input type="checkbox" checked={sourceReferenceIds.includes(source.id)} {...callValidationProps("sourceReferenceIds", fieldErrors)} onChange={(event) => updateField("sourceReferenceIds", setSourceReferenceIds, event.target.checked ? [...sourceReferenceIds, source.id] : sourceReferenceIds.filter((id) => id !== source.id))} className="mt-1 accent-[var(--accent)]" />
              <span className="min-w-0">
                <span className="block font-medium">{source.title}</span>
                {source.publisher ? <span className="muted mt-1 block text-xs">{source.publisher}</span> : null}
              </span>
            </label>
          ))}
          {sources.length === 0 ? <p className="muted text-xs">No source references registered yet.</p> : null}
        </div>
        <CallFieldError field="sourceReferenceIds" errors={fieldErrors} />
      </section>

      {dirty ? <p role="status" className="muted text-xs">Unsaved changes. Your edits are not saved until you choose Save draft.</p> : null}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-6">
        <button type="submit" disabled={pending || (!initial && (!projectId || opportunities.length === 0))} className="rounded-full action-primary px-7 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-50">
          {pending ? "SAVING…" : initial ? "SAVE DRAFT" : "CREATE CALL DRAFT"}
        </button>
        <span className="muted text-xs">Every save creates an immutable setup revision.</span>
      </div>
    </form>
  );
}

export function CallEventEditor({ callId }: { callId: string }) {
  const router = useRouter();
  const [eventType, setEventType] = useState("COMMENTARY");
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const paragraph = text.trim();
    if (!paragraph) {
      setError("Write an update before appending it.");
      return;
    }
    setPending(true);
    setError(null);
    const body = {
      schemaVersion: 1,
      blocks: paragraph.split(/\n\s*\n/).map((content) => ({
        type: "paragraph",
        content: [{ type: "text", text: content.trim() }],
      })),
    };
    try {
      const response = await fetch(`/api/admin/calls/${callId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, body }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.message ?? "The update could not be appended.");
        return;
      }
      setText("");
      setDirty(false);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={pending} className="panel space-y-4 p-5">
      <p className="eyebrow">APPEND LIVE UPDATE</p>
      <p className="muted text-xs">This adds a permanent timeline event. It does not change the issued entry, targets or invalidation.</p>
      <div className="space-y-2">
        <label htmlFor="call-event-type" className="eyebrow block">UPDATE TYPE</label>
        <select id="call-event-type" value={eventType} onChange={(event) => { setEventType(event.target.value); setError(null); setDirty(true); }} className="w-full rounded-lg border border-[var(--line)] form-control px-3 py-2 text-sm">
          <option value="COMMENTARY">Commentary</option>
          <option value="ENTRY_FILLED">Entry filled</option>
          <option value="TARGET_REACHED">Target reached</option>
          <option value="STOP_HIT">Stop / invalidation</option>
          <option value="PARTIAL_EXIT">Partial exit</option>
          <option value="CLOSED">Call closed</option>
          <option value="AMENDMENT">Amendment note</option>
          <option value="NOTE">Other note</option>
        </select>
      </div>
      <div className="space-y-2">
        <label htmlFor="call-event-text" className="eyebrow block">UPDATE DETAILS</label>
        <textarea id="call-event-text" required rows={4} value={text} onChange={(event) => { setText(event.target.value); setError(null); setDirty(true); }} placeholder="Write the timestamped update and its context…" className="w-full rounded-lg border border-[var(--line)] form-control px-3 py-2 text-sm leading-6" />
      </div>
      {dirty ? <p role="status" className="muted text-xs">Unsaved update. Your text is not saved until you append it.</p> : null}
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-full border border-[var(--line-strong)] px-5 py-2 text-xs font-semibold disabled:opacity-50">
        {pending ? "APPENDING…" : "APPEND EVENT"}
      </button>
    </form>
  );
}
