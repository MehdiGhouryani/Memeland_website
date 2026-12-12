"use client";

import { useId, useState } from "react";

export type SourceReferenceOption = {
  id: string;
  title: string;
  publisher: string | null;
};

export function SourceReferenceList({
  sources,
  selectedIds,
  onChange,
  disabled = false,
}: {
  sources: SourceReferenceOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingSources = normalizedQuery
    ? sources.filter((source) =>
        `${source.title} ${source.publisher ?? ""}`.toLocaleLowerCase().includes(normalizedQuery),
      )
    : sources;
  const selectedSources = matchingSources.filter((source) => selectedIds.includes(source.id));
  const unselectedSources = matchingSources.filter((source) => !selectedIds.includes(source.id));
  const visibleSources = normalizedQuery || expanded
    ? matchingSources
    : [
        ...selectedSources,
        ...unselectedSources.slice(0, Math.max(0, 8 - selectedSources.length)),
      ];
  const hiddenCount = matchingSources.length - visibleSources.length;

  function updateSelection(sourceId: string, checked: boolean) {
    if (checked) {
      if (!selectedIds.includes(sourceId)) onChange([...selectedIds, sourceId]);
      return;
    }
    onChange(selectedIds.filter((id) => id !== sourceId));
  }

  return (
    <div role="group" aria-label="Source references">
      {sources.length > 8 ? (
        <div className="mt-4">
          <label htmlFor={searchId} className="eyebrow block">SEARCH SOURCES</label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title or publisher"
            autoComplete="off"
            disabled={disabled}
            className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm"
          />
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
      ) : normalizedQuery ? (
        <p role="status" className="muted mt-3 text-xs">No sources match this search. Try another title or publisher.</p>
      ) : null}
      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          disabled={disabled}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          SHOW ALL {matchingSources.length} SOURCES
        </button>
      ) : null}
      {!normalizedQuery && expanded && sources.length > 8 ? (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          disabled={disabled}
          className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-3 text-xs font-semibold disabled:opacity-50"
        >
          SHOW FEWER
        </button>
      ) : null}
      <p className={selectedIds.length > 0 ? "mt-4 text-xs text-[var(--accent)]" : "muted mt-4 text-xs"}>
        {selectedIds.length} source{selectedIds.length === 1 ? "" : "s"} selected
      </p>
    </div>
  );
}
