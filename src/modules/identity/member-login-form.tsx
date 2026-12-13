"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
  const [action, setAction] = useState<"send" | "resend" | "verify" | null>(null);
  const pending = action !== null;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const otpInput = useRef<HTMLInputElement>(null);
  const returningToEmail = useRef(false);

  useEffect(() => {
    if (codeSent) {
      otpInput.current?.focus();
    } else if (returningToEmail.current) {
      emailInput.current?.focus();
      returningToEmail.current = false;
    }
  }, [codeSent]);

  async function requestCode(kind: "send" | "resend") {
    if (pending) return;
    setAction(kind);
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
      setOtp("");
      setCodeSent(true);
      setNotice(copy.sent);
      if (kind === "resend") otpInput.current?.focus();
    } catch {
      setError(copy.genericError);
    } finally {
      setAction(null);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || otp.length !== 6) return;
    setAction("verify");
    setNotice(null);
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
      setAction(null);
    }
  }

  return (
    <div className="member-login-panel panel w-full max-w-md space-y-5 p-7 md:p-8">
      {!codeSent ? (
        <form aria-busy={pending} onSubmit={(event) => {
          event.preventDefault();
          void requestCode("send");
        }} className="space-y-5">
          <label className="block">
            <span className="eyebrow">{copy.email}</span>
            <input ref={emailInput} readOnly={pending} dir="ltr" required type="email" autoComplete="email" maxLength={254} value={email}
              aria-describedby={error ? "member-login-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-sm" />
          </label>
          <button type="submit" disabled={pending}
            className="w-full rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-60">
            {pending ? copy.sending : copy.sendCode}
          </button>
        </form>
      ) : (
        <form aria-busy={pending} onSubmit={verifyCode} className="space-y-5">
          <p className="muted text-sm leading-6">
            {copy.sentTo}{" "}
            <bdi dir="ltr" className="member-login__email-target font-numeric">{email.trim().toLowerCase()}</bdi>
          </p>
          <label className="block">
            <span className="eyebrow">{copy.code}</span>
            <input ref={otpInput} readOnly={pending} required type="text" inputMode="numeric" autoComplete="one-time-code"
              aria-describedby={error ? "member-login-error" : undefined}
              pattern="[0-9]{6}" minLength={6} value={otp}
              onChange={(event) => {
                setError(null);
                // Normalize pasted separators before applying the six-digit limit.
                setOtp(event.target.value
                  .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0)))
                  .replace(/[^0-9]/g, "").slice(0, 6));
              }}
              className="mt-2 w-full rounded-lg border border-[var(--line)] form-control px-4 py-3 text-center font-mono text-lg tracking-[.4em]" dir="ltr" />
          </label>
          <button type="submit" disabled={pending || otp.length !== 6}
            className="w-full rounded-full action-primary px-6 py-3 text-xs font-bold tracking-wider text-[var(--accent-foreground)] disabled:opacity-60">
            {action === "verify" ? copy.verifying : copy.verifyCode}
          </button>
          <div className="flex flex-wrap justify-between gap-3 text-xs">
            <button type="button" disabled={pending} onClick={() => { returningToEmail.current = true; setCodeSent(false); setOtp(""); setError(null); setNotice(null); }} className="action-secondary">{copy.back}</button>
            <button type="button" disabled={pending} onClick={() => void requestCode("resend")} className="text-[var(--accent)] disabled:opacity-60">{action === "resend" ? copy.sending : copy.resend}</button>
          </div>
        </form>
      )}
      {error ? <p id="member-login-error" role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
      {notice ? <p role="status" className="text-sm text-[var(--accent)]">{notice}</p> : null}
    </div>
  );
}
