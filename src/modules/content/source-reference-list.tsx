"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { useEffect, useId, useRef, useState } from "react";

export type SourceReferenceOption = {
  id: string;
  title: string;
  publisher: string | null;
};

function isSourceReference(value: unknown): value is SourceReferenceOption {
  if (!value || typeof value !== "object") return false;
  const source = value as Partial<SourceReferenceOption>;
  return typeof source.id === "string" && typeof source.title === "string" &&
    (source.publisher === null || typeof source.publisher === "string");
}

function mergeSources(current: SourceReferenceOption[], incoming: SourceReferenceOption[]) {
  const knownIds = new Set(current.map((source) => source.id));
  return [...current, ...incoming.filter((source) => !knownIds.has(source.id))];
}

export function SourceReferenceList({
  sources,
  selectedIds,
  onChange,
  disabled = false,
  hasMore = false,
}: {
  sources: SourceReferenceOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  hasMore?: boolean;
}) {
  const { t } = useAdminTranslator();
  const searchId = useId();
  const [availableSources, setAvailableSources] = useState(sources);
  const [page, setPage] = useState(1);
  const [hasMoreSources, setHasMoreSources] = useState(hasMore);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [searchSources, setSearchSources] = useState<SourceReferenceOption[] | null>(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchHasMore, setSearchHasMore] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState<"search" | "more" | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const [loadError, setLoadError] = useState<string | null>(null);

  const selectedSources = availableSources.filter((source) => selectedIds.includes(source.id));
  const matchingSources = activeQuery ? searchSources ?? [] : availableSources;
  const unselectedSources = matchingSources.filter((source) => !selectedIds.includes(source.id));
  const visibleOptions = [...selectedSources, ...unselectedSources];
  const visibleSources = expanded
    ? visibleOptions
    : [
        ...selectedSources,
        ...unselectedSources.slice(0, Math.max(0, 8 - selectedSources.length)),
      ];
  const hiddenCount = visibleOptions.length - visibleSources.length;
  const canLoadMore = activeQuery ? searchHasMore : hasMoreSources;

  function clearSearch() {
    request.current?.abort();
    request.current = null;
    setLoading(null);
    setActiveQuery("");
    setSearchSources(null);
    setSearchPage(1);
    setSearchHasMore(false);
    setExpanded(false);
    setLoadError(null);
  }

  async function fetchSources(more = false) {
    if (request.current || (more && !canLoadMore)) return;
    const term = more ? activeQuery : query.trim();
    if (!more && !term) return clearSearch();
    if (term && (term.length < 2 || term.length > 100)) {
      setLoadError(t("Enter 2 to 100 characters to search."));
      return;
    }

    const nextPage = more ? (term ? searchPage : page) + 1 : 1;
    const params = new URLSearchParams({ page: String(nextPage), pageSize: "50", view: "picker" });
    if (term) params.set("q", term);
    const controller = new AbortController();
    request.current = controller;
    setLoading(more ? "more" : "search");
    setLoadError(null);
    try {
      const response = await fetch(`/api/admin/sources?${params}`, { signal: controller.signal });
      const result = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok || result?.page !== nextPage || typeof result.hasMore !== "boolean" ||
          !Array.isArray(result.items) || !result.items.every(isSourceReference)) {
        throw new Error(t(result?.message ?? "Sources could not be loaded. Try again."));
      }
      const items: SourceReferenceOption[] = result.items;
      if (term) {
        setSearchSources((current) => more ? mergeSources(current ?? [], items) : items);
        setSearchPage(nextPage);
        setSearchHasMore(result.hasMore);
        setActiveQuery(term);
      } else {
        setAvailableSources((current) => mergeSources(current, items));
        setPage(nextPage);
        setHasMoreSources(result.hasMore);
      }
      setExpanded(more);
    } catch (error) {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : t("Sources could not be loaded. Try again."));
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(null);
      }
    }
  }

  function updateSelection(sourceId: string, checked: boolean) {
    if (checked) {
      const selectedSource = (searchSources ?? []).find((source) => source.id === sourceId);
      if (selectedSource) {
        setAvailableSources((current) => mergeSources(current, [selectedSource]));
      }
      if (!selectedIds.includes(sourceId)) onChange([...selectedIds, sourceId]);
      return;
    }
    onChange(selectedIds.filter((id) => id !== sourceId));
  }

  const showSearch = availableSources.length > 8 || hasMoreSources || Boolean(activeQuery);

  return (
    <div role="group" aria-label={t("Source references")}>
      {showSearch ? (
        <div className="mt-4">
          <label htmlFor={searchId} className="eyebrow block">{t("SEARCH SOURCES")}</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (activeQuery || request.current || loadError) clearSearch();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void fetchSources();
                }
              }}
              placeholder={t("Title or publisher")}
              autoComplete="off"
              disabled={disabled}
              className="min-w-[190px] flex-1 rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => void fetchSources()}
              disabled={disabled || !!loading}
              className="rounded-lg border border-[var(--line-strong)] px-4 py-3 text-xs font-semibold disabled:opacity-50"
            >
              {t(loading === "search" ? "SEARCHING…" : "SEARCH")}
            </button>
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  clearSearch();
                }}
                disabled={disabled}
                className="rounded-lg border border-[var(--line-strong)] px-4 py-3 text-xs font-semibold disabled:opacity-50"
              >
                {t("CLEAR")}
              </button>
            ) : null}
          </div>
          {activeQuery ? <p className="muted mt-2 text-xs">{t("Results for “{query}”. Selected sources remain visible.").replace("{query}", activeQuery)}</p> : null}
        </div>
      ) : null}
      {activeQuery && matchingSources.length === 0 ? (
        <p role="status" className="muted mt-3 text-xs">{t("No sources match this search. Try another title or publisher.")}</p>
      ) : null}
      {visibleSources.length > 0 ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {visibleSources.map((source) => (
            <label key={source.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--line)] p-3 text-sm">
              <input
                type="checkbox"
                checked={selectedIds.includes(source.id)}
                disabled={disabled}
                onChange={(event) => updateSelection(source.id, event.target.checked)}
                className="mt-1 accent-[var(--accent)]"
              />
              <span className="min-w-0">
                <span className="block font-medium">{source.title}</span>
                {source.publisher ? <span className="muted mt-1 block text-xs">{source.publisher}</span> : null}
              </span>
            </label>
          ))}
        </div>

      ) : null}
      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          disabled={disabled || !!loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          {t(activeQuery ? "SHOW ALL {count} MATCHING SOURCES" : "SHOW ALL {count} SOURCES").replace("{count}", String(visibleOptions.length))}
        </button>
      ) : null}
      {expanded && visibleOptions.length > 8 ? (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          disabled={disabled || !!loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          {t("SHOW FEWER")}
        </button>
      ) : null}
      {canLoadMore ? (
        <button
          type="button"
          onClick={() => void fetchSources(true)}
          disabled={disabled || !!loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          {t(loading === "more" ? "LOADING SOURCES…" : activeQuery ? "LOAD MORE SEARCH RESULTS" : "LOAD MORE SOURCES")}
        </button>
      ) : null}
      {loadError ? <p role="alert" className="mt-3 text-xs text-[var(--danger)]">{loadError}</p> : null}
      <p className={selectedIds.length > 0 ? "mt-4 text-xs text-[var(--accent)]" : "muted mt-4 text-xs"}>
        {t(selectedIds.length === 1 ? "{count} source selected" : "{count} sources selected").replace("{count}", String(selectedIds.length))}
      </p>
    </div>
  );
}
