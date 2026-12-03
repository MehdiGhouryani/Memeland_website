"use client";

import { createAuthClient } from "better-auth/react";
import { useState } from "react";

const authClient = createAuthClient();

export function AdminSignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await authClient.signOut();
    } finally {
      window.location.assign("/admin/login");
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="rounded-full border border-[var(--line)] px-4 py-2 text-[10px] tracking-wider disabled:opacity-60"
    >
      {pending ? "SIGNING OUT…" : "SIGN OUT"}
    </button>
  );
}
