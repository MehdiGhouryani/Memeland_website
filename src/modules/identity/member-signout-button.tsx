"use client";

import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const memberAuthClient = createAuthClient({ basePath: "/api/member-auth" });

export function MemberSignOutButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await memberAuthClient.signOut();
      router.replace("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={() => void signOut()} disabled={pending}
      className="rounded-full border border-[var(--line)] px-5 py-2.5 text-xs disabled:opacity-60">
      {pending ? "…" : label}
    </button>
  );
}
