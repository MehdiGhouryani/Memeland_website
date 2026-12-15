"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import { getAdminMessages } from "@/lib/i18n/admin-messages";
import type { SupportedLocale } from "@/lib/i18n/locales";

const authClient = createAuthClient();

export function AdminLoginForm({ locale }: { locale: SupportedLocale }) {
  const router = useRouter();
  const messages = getAdminMessages(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<"credentials" | "unavailable" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        callbackURL: "/admin",
      });

      if (result.error) {
        setError("credentials");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("unavailable");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="panel w-full max-w-md space-y-5 p-8">
      <div>
        <label htmlFor="admin-email" className="eyebrow block">{messages.login.email}</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm text-[var(--text)]"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="eyebrow block">{messages.login.password}</label>
        <input
          id="admin-password"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          minLength={12}
          maxLength={128}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm text-[var(--text)]"
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error === "credentials" ? messages.login.credentialsError : messages.login.unavailableError}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={submitting}
        className={"w-full rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)] disabled:cursor-not-allowed disabled:opacity-60" + (locale === "en" ? " tracking-wider" : "")}
      >
        {submitting ? messages.login.signingIn : messages.login.signIn}
      </button>
      <p className="muted text-xs leading-6">
        {messages.login.restrictedNotice}
      </p>
    </form>
  );
}
