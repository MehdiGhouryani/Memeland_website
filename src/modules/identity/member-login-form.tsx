"use client";

import { useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";
import { usePathname, useRouter } from "next/navigation";

const memberAuthClient = createAuthClient({
  basePath: "/api/member-auth",
  plugins: [emailOTPClient()],
});

export function MemberLoginForm({ copy }: {
  copy: {
    email: string;
    sendCode: string;
    code: string;
    verifyCode: string;
    sent: string;
    sentTo: string;
    resend: string;
    back: string;
    genericError: string;
    sending: string;
    verifying: string;
  };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await memberAuthClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      });
      if (result.error) {
        setError(copy.genericError);
        return;
      }
      setCodeSent(true);
      setNotice(copy.sent);
    } catch {
      setError(copy.genericError);
    } finally {
      setPending(false);
    }
  }

  async function resendCode() {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await memberAuthClient.emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      });
      if (result.error) {
        setError(copy.genericError);
        return;
      }
      setNotice(copy.sent);
    } catch {
      setError(copy.genericError);
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const result = await memberAuthClient.signIn.emailOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      if (result.error) {
        setError(copy.genericError);
        return;
      }
      router.replace(pathname.startsWith("/en/") ? "/en/member" : "/member");
      router.refresh();
    } catch {
      setError(copy.genericError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="panel w-full max-w-md space-y-5 p-7 md:p-8">
      {!codeSent ? (
        <form onSubmit={sendCode} className="space-y-5">
          <label className="block">
            <span className="eyebrow">{copy.email}</span>
            <input required type="email" autoComplete="email" maxLength={254} value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
          </label>
          <button type="submit" disabled={pending}
            className="w-full rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-60">
            {pending ? copy.sending : copy.sendCode}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="space-y-5">
          <p className="muted text-sm leading-6">
            {copy.sentTo}{" "}
            <bdi dir="ltr" className="member-login__email-target font-numeric">{email.trim().toLowerCase()}</bdi>
          </p>
          <label className="block">
            <span className="eyebrow">{copy.code}</span>
            <input required type="text" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" minLength={6} maxLength={6} value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-center font-mono text-lg tracking-[.4em]" dir="ltr" />
          </label>
          <button type="submit" disabled={pending || otp.length !== 6}
            className="w-full rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-60">
            {pending ? copy.verifying : copy.verifyCode}
          </button>
          <div className="flex flex-wrap justify-between gap-3 text-xs">
            <button type="button" onClick={() => { setCodeSent(false); setOtp(""); setNotice(null); }} className="action-secondary">{copy.back}</button>
            <button type="button" disabled={pending} onClick={() => void resendCode()} className="text-[var(--accent)] disabled:opacity-60">{pending ? copy.sending : copy.resend}</button>
          </div>
        </form>
      )}
      {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {notice ? <p role="status" className="text-sm text-[var(--accent)]">{notice}</p> : null}
    </div>
  );
}
