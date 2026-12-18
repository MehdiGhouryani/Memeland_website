import "server-only";

import { env } from "@/lib/env";

export const memberEmailReady = Boolean(
  env.RESEND_API_KEY?.trim() && env.MEMBER_EMAIL_FROM?.trim() &&
  !/@example\.(com|org|net)>?$/i.test(env.MEMBER_EMAIL_FROM.trim()) &&
  (env.CI === "true" || !/placeholder/i.test(env.RESEND_API_KEY)),
);

export async function sendMemberSignInCode(email: string, otp: string): Promise<void> {
  if (!memberEmailReady) {
    throw new Error("Member email delivery is not configured.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.MEMBER_EMAIL_FROM,
      to: [email],
      subject: "Your MemeLand sign-in code",
      text: [
        "Your MemeLand sign-in code is: " + otp,
        "",
        "This code expires in five minutes.",
        "Never share this code with anyone.",
        "If you did not request it, you can ignore this email.",
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error("Member email delivery failed.");
  }
}
