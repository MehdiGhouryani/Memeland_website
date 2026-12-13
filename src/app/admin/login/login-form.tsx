"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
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
        setError("Sign in failed. Check your credentials or contact the owner.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="panel w-full max-w-md space-y-5 p-8">
      <div>
        <label htmlFor="admin-email" className="eyebrow block">EMAIL</label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm text-[var(--text)]"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="eyebrow block">PASSWORD</label>
        <input
          id="admin-password"
          name="password"
          type="password"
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
        <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>
      ) : null}
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "SIGNING IN…" : "SIGN IN"}
      </button>
      <p className="muted text-xs leading-6">
        Access is restricted to invited MemeLand team members. Public registration is disabled.
      </p>
    </form>
  );
}
