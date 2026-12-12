"use client";

import { useEffect, useState } from "react";

/**
 * Tracks whether an editor contains unsaved changes and registers one browser
 * beforeunload guard while those changes are present.
 *
 * This intentionally protects refresh/close/navigation away from the document;
 * it does not intercept in-app router transitions.
 */
export function useUnsavedChanges() {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeave);
    return () => window.removeEventListener("beforeunload", warnBeforeLeave);
  }, [dirty]);

  return [dirty, setDirty] as const;
}
