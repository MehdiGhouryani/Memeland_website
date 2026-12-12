"use client";

import { useId, useState } from "react";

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
  const [loading, setLoading] = useState(false);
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
    setActiveQuery("");
    setSearchSources(null);
    setSearchPage(1);
    setSearchHasMore(false);
    setExpanded(false);
    setLoadError(null);
  }

  async function runSearch() {
    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      clearSearch();
      return;
    }
    if (loading) return;
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(
        `/api/admin/sources?q=${encodeURIComponent(normalizedQuery)}&page=1&pageSize=50`,
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result || !Array.isArray(result.items)) {
        throw new Error(result?.message ?? "Source references could not be searched.");
      }
      setSearchSources(result.items.filter(isSourceReference));
      setSearchPage(typeof result.page === "number" && Number.isSafeInteger(result.page) ? result.page : 1);
      setSearchHasMore(result.hasMore === true);
      setActiveQuery(normalizedQuery);
      setExpanded(false);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Source references could not be searched.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (loading || !canLoadMore) return;
    setLoading(true);
    setLoadError(null);
    const nextPage = activeQuery ? searchPage + 1 : page + 1;
    const params = new URLSearchParams({ page: String(nextPage), pageSize: "50" });
    if (activeQuery) params.set("q", activeQuery);
    try {
      const response = await fetch(`/api/admin/sources?${params.toString()}`);
      const result = await response.json().catch(() => null);
      if (!response.ok || !result || !Array.isArray(result.items)) {
        throw new Error(result?.message ?? "Additional source references could not be loaded.");
      }
      const nextSources = result.items.filter(isSourceReference);
      const returnedPage = typeof result.page === "number" && Number.isSafeInteger(result.page)
        ? result.page
        : nextPage;
      if (activeQuery) {
        setSearchSources((current) => mergeSources(current ?? [], nextSources));
        setSearchPage(returnedPage);
        setSearchHasMore(result.hasMore === true);
      } else {
        setAvailableSources((current) => mergeSources(current, nextSources));
        setPage(returnedPage);
        setHasMoreSources(result.hasMore === true);
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Additional source references could not be loaded.");
    } finally {
      setLoading(false);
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
    <div role="group" aria-label="Source references">
      {showSearch ? (
        <div className="mt-4">
          <label htmlFor={searchId} className="eyebrow block">SEARCH SOURCES</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (activeQuery) clearSearch();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void runSearch();
                }
              }}
              placeholder="Search by title or publisher"
              autoComplete="off"
              disabled={disabled || loading}
              className="min-w-0 flex-1 rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => void runSearch()}
              disabled={disabled || loading}
              className="rounded-lg border border-[var(--line-strong)] px-4 py-3 text-xs font-semibold disabled:opacity-50"
            >
              {loading && !activeQuery ? "SEARCHING…" : "SEARCH"}
            </button>
            {activeQuery ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  clearSearch();
                }}
                disabled={disabled || loading}
                className="rounded-lg border border-[var(--line-strong)] px-4 py-3 text-xs font-semibold disabled:opacity-50"
              >
                CLEAR
              </button>
            ) : null}
          </div>
          {activeQuery ? <p className="muted mt-2 text-xs">Results for “{activeQuery}”. Selected sources remain visible.</p> : null}
        </div>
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
      ) : activeQuery && matchingSources.length === 0 ? (
        <p role="status" className="muted mt-3 text-xs">No sources match this search. Try another title or publisher.</p>
      ) : null}
      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          disabled={disabled || loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          SHOW ALL {visibleOptions.length} {activeQuery ? "MATCHING " : ""}SOURCES
        </button>
      ) : null}
      {expanded && visibleOptions.length > 8 ? (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          disabled={disabled || loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          SHOW FEWER
        </button>
      ) : null}
      {canLoadMore ? (
        <button
          type="button"
          onClick={() => void loadMore()}
          disabled={disabled || loading}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          {loading ? "LOADING SOURCES…" : activeQuery ? "LOAD MORE SEARCH RESULTS" : "LOAD MORE SOURCES"}
        </button>
      ) : null}
      {loadError ? <p role="alert" className="mt-3 text-xs text-[var(--danger)]">{loadError}</p> : null}
      <p className={selectedIds.length > 0 ? "mt-4 text-xs text-[var(--accent)]" : "muted mt-4 text-xs"}>
        {selectedIds.length} source{selectedIds.length === 1 ? "" : "s"} selected
      </p>
    </div>
  );
}
