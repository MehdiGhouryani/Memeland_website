import "server-only";

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AdminAuthenticationError } from "@/lib/admin-session";
import { AdminAuthorizationError } from "@/modules/identity/permissions";
import { ArticleWorkflowError } from "@/modules/content/article-service";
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

export async function readAdminJsonBody(request: Request): Promise<unknown> {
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
): Promise<NextResponse> {
  try {
    const data = await operation();
    return NextResponse.json(data, {
      status: successStatus,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toAdminApiErrorResponse(error);
  }
}
