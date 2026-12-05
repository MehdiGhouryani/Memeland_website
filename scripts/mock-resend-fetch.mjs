import { writeFile } from "node:fs/promises";

const originalFetch = globalThis.fetch;
const capturePath = process.env.MEMBER_TEST_OTP_CAPTURE_FILE;

if (!capturePath) {
  throw new Error("The member OTP capture file is required for the CI-only Resend transport mock.");
}

globalThis.fetch = async (input, init) => {
  const requestUrl = input instanceof Request ? input.url : String(input);
  if (requestUrl !== "https://api.resend.com/emails") {
    return originalFetch(input, init);
  }

  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  if (headers.get("authorization") !== "Bearer re_ci_only_placeholder") {
    return new Response(JSON.stringify({ message: "CI mail mock rejected an unexpected credential." }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }

  const bodyText = typeof init?.body === "string"
    ? init.body
    : input instanceof Request
      ? await input.clone().text()
      : "";
  const payload = JSON.parse(bodyText);
  const match = String(payload.text ?? "").match(/sign-in code is:\s*([0-9]{6})/i);

  if (!match || !Array.isArray(payload.to) || payload.to.length !== 1) {
    return new Response(JSON.stringify({ message: "CI mail mock received an invalid OTP email." }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  await writeFile(capturePath, JSON.stringify({
    otp: match[1],
    recipient: payload.to[0],
    subject: payload.subject,
  }), { encoding: "utf8", mode: 0o600 });

  return new Response(JSON.stringify({ id: "mock-resend-ci-member-otp" }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};
