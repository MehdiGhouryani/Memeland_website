"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

export function useDraftSlug(initial: string | undefined) {
  const [slug, setSlug] = useState(initial ?? "");
  const [manual, setManual] = useState(initial !== undefined);

  function editSlug(value: string) {
    setManual(true);
    setSlug(value);
  }

  function suggestSlug(title: string) {
    if (manual) return false;
    setSlug(title.normalize("NFC").trim().toLowerCase()
      .replace(/[\s\p{Z}\u200c_-]+/gu, "-").replace(/^-+|-+$/gu, ""));
    return true;
  }

  return { slug, editSlug, suggestSlug };
}

type EditorProps = Pick<ComponentProps<"form">, "onSubmit" | "onChange" | "children"> & {
  pending: boolean;
  error: string | null;
  compact?: boolean;
};

export function EditorForm({ pending, error, compact, children, ...handlers }: EditorProps) {
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!error || pending || !form.current) return;
    const invalid = form.current.querySelector<HTMLElement>('[aria-invalid="true"]');
    const target = invalid ?? form.current.querySelector<HTMLElement>('[role="alert"]');
    if (!target) return;
    target.closest("details")?.setAttribute("open", "");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
  }, [error, pending]);

  return (
    <form ref={form} {...handlers} aria-busy={pending} className="panel content-editor">
      <fieldset disabled={pending} className={compact ? "min-w-0 space-y-4 p-5" : "min-w-0 space-y-6 p-6 md:p-8"}>
        {children}
      </fieldset>
    </form>
  );
}
