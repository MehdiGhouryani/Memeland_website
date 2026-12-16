import "server-only";

import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { ZodError } from "zod";
import { AdminAuthenticationError } from "@/lib/admin-session";
import { AdminAuthorizationError } from "@/modules/identity/permissions";
import { ArticleWorkflowError } from "@/modules/content/article-workflow-error";
import { ProjectWorkflowError } from "@/modules/content/project-service";
import { CallWorkflowError } from "@/modules/content/call-service";
import { MemberManagementError } from "@/modules/identity/member-service";
import { AdminTeamManagementError } from "@/modules/identity/admin-team-service";

class AdminApiInputError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "AdminApiInputError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function assertAdminRequestOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) {
    throw new AdminApiInputError(403, "UNTRUSTED_ORIGIN", "The request origin is not allowed.");
  }

  const parsedOrigin = new URL(origin);
  const expectedOrigin = new URL(env.APP_URL).origin;
  const isConfiguredOrigin =
    origin === parsedOrigin.origin &&
    parsedOrigin.origin === expectedOrigin &&
    !parsedOrigin.username &&
    !parsedOrigin.password;
  const isCiLoopbackOrigin =
    env.CI === "true" &&
    env.MEMELAND_CI_TRUST_LOOPBACK_ORIGIN === "1" &&
    env.APP_URL === "https://memeland.test" &&
    parsedOrigin.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(parsedOrigin.hostname) &&
    parsedOrigin.port.length > 0 &&
    parsedOrigin.origin === origin &&
    !parsedOrigin.username &&
    !parsedOrigin.password;
  const fetchSite = request.headers.get("sec-fetch-site");

  if (
    (!isConfiguredOrigin && !isCiLoopbackOrigin) ||
    (fetchSite !== null && fetchSite !== "same-origin")
  ) {
    throw new AdminApiInputError(403, "UNTRUSTED_ORIGIN", "The request origin is not allowed.");
  }
}

export async function readAdminJsonBody(request: Request): Promise<unknown> {
  assertAdminRequestOrigin(request);
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim();
  if (contentType !== "application/json") {
    throw new AdminApiInputError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request body as application/json.");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  const maxBytes = 512 * 1024;
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new AdminApiInputError(413, "PAYLOAD_TOO_LARGE", "The request body exceeds the 512 KiB limit.");
  }

  const reader = request.body?.getReader();
  if (!reader) {
    throw new AdminApiInputError(400, "INVALID_JSON", "The request body is empty.");
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new AdminApiInputError(413, "PAYLOAD_TOO_LARGE", "The request body exceeds the 512 KiB limit.");
      }
      chunks.push(value);
    }

    const body = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(body)) as unknown;
  } catch (error) {
    if (error instanceof AdminApiInputError) throw error;
    throw new AdminApiInputError(400, "INVALID_JSON", "The request body is not valid JSON.");
  } finally {
    reader.releaseLock();
  }
}

function toAdminApiErrorResponse(error: unknown): NextResponse {
  if (error instanceof AdminAuthenticationError) {
    return NextResponse.json(
      { error: "UNAUTHENTICATED", message: "Authentication is required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (error instanceof AdminAuthorizationError) {
    return NextResponse.json(
      { error: "FORBIDDEN", message: error.message },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (error instanceof ArticleWorkflowError || error instanceof ProjectWorkflowError || error instanceof CallWorkflowError || error instanceof MemberManagementError || error instanceof AdminTeamManagementError || error instanceof AdminApiInputError) {
    return NextResponse.json(
      { error: error.code, message: error.message },
      { status: error.statusCode, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: "INVALID_INPUT",
        message: "The submitted data is invalid.",
        issues: error.issues.map((issue) => ({
          path: issue.path.map(String),
          code: issue.code,
          message: issue.message,
        })),
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  ) {
    return NextResponse.json(
      { error: "CONTENT_CONFLICT", message: "A record with the same unique value already exists." },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: "INTERNAL_ERROR", message: "The request could not be completed." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function runAdminApi<T>(
  operation: () => Promise<T>,
  successStatus = 200,
  request?: Request,
): Promise<NextResponse> {
  try {
    if (request && !["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) {
      assertAdminRequestOrigin(request);
    }
    const data = await operation();
    return NextResponse.json(data, {
      status: successStatus,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toAdminApiErrorResponse(error);
  }
}
