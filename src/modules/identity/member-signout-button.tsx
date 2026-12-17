"use client";

import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";

const memberAuthClient = createAuthClient({ basePath: "/api/member-auth" });

export function MemberSignOutButton({ mini, locale, label, pendingLabel, errorLabel }: {
  mini?: boolean;
  locale: SupportedLocale;
  label: string;
  pendingLabel: string;
  errorLabel: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setPending(true);
    setError(false);
    try {
      const failed = mini
        ? !(await fetch("/api/mini", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "logout" }),
          })).ok
        : !!(await memberAuthClient.signOut()).error;
      if (failed) {
        setError(true);
        return;
      }
      if (mini) sessionStorage.removeItem("ml-tab");
      router.replace(localizePathname("/", locale));
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={() => void signOut()} disabled={pending}
        className="rounded-full border border-[var(--line)] px-5 py-2.5 text-xs disabled:opacity-60">
        {pending ? pendingLabel : label}
      </button>
      {error ? <p role="alert" className="text-xs text-[var(--danger)]">{errorLabel}</p> : null}
    </div>
  );
}
