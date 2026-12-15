"use client";

import { useAdminTranslator } from "@/components/admin-locale-provider";

import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const authClient = createAuthClient();

export function AdminSignOutButton() {
  const { t } = useAdminTranslator();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(t("Sign out could not be completed. Please retry."));
        return;
      }
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError(t("Sign out could not be completed. Please retry."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error ? <span role="alert" className="text-xs text-[var(--danger)]">{error}</span> : null}
      <button type="button" onClick={signOut} disabled={pending} className="rounded-full border border-[var(--line)] px-4 py-2 text-[10px] tracking-wider disabled:opacity-60">
        {pending ? "SIGNING OUT…" : "SIGN OUT"}
      </button>
    </div>
  );
}
