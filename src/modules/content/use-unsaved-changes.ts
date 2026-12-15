"use client";

import { useEffect, useState } from "react";
import { useAdminLocale } from "@/components/admin-locale-provider";
import { translateAdminText } from "@/lib/i18n/admin-messages";

/**
 * Protects dirty editorial forms from document unloads and same-origin link
 * navigation. Browser history back/forward is intentionally left to the
 * browser's native navigation behavior.
 */
export function useUnsavedChanges() {
  const { locale } = useAdminLocale();
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;

    const warnBeforeLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    const confirmInternalNavigation = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return;

      let destination: URL;
      try {
        destination = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (destination.origin !== window.location.origin) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      ) return;

      if (window.confirm(translateAdminText(locale, "You have unsaved changes. Leave this page?"))) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    };

    window.addEventListener("beforeunload", warnBeforeLeave);
    document.addEventListener("click", confirmInternalNavigation, true);

    return () => {
      window.removeEventListener("beforeunload", warnBeforeLeave);
      document.removeEventListener("click", confirmInternalNavigation, true);
    };
  }, [dirty, locale]);

  return [dirty, setDirty] as const;
}
