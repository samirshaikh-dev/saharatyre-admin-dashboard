import crypto from "node:crypto";
import { NextResponse } from "next/server";

export function jsonOk(data, options = {}) {
  const { meta, status = 200, headers } = options;
  const body = meta !== undefined ? { data, meta } : { data };
  return NextResponse.json(body, { status, headers });
}

export function jsonCreated(data, options = {}) {
  const { meta, headers } = options;
  const body = meta !== undefined ? { data, meta } : { data };
  return NextResponse.json(body, { status: 201, headers });
}

export function jsonError(message, status = 400, options = {}) {
  const { code, details, headers } = options;
  const errorCode = code ?? defaultErrorCodeForStatus(status);
  const error = {
    code: errorCode,
    message,
    ...(details ? { details } : {}),
  };
  return NextResponse.json({ error }, { status, headers });
}

export function zodErrorResponse(zodError, status = 400) {
  const details = zodError.issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));
  const firstMessage = details[0]?.message ?? "Invalid request payload.";
  return jsonError(firstMessage, status, {
    code: "VALIDATION_ERROR",
    details,
  });
}

export function computeEtag(payload) {
  const hash = crypto
    .createHash("sha256")
    .update(typeof payload === "string" ? payload : JSON.stringify(payload))
    .digest("base64url")
    .slice(0, 22);
  return `"${hash}"`;
}

export function isEtagMatch(request, etag) {
  const ifNoneMatch = request.headers.get("if-none-match");
  if (!ifNoneMatch) return false;
  return ifNoneMatch
    .split(",")
    .map((tag) => tag.trim())
    .includes(etag);
}

function defaultErrorCodeForStatus(status) {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 413:
      return "PAYLOAD_TOO_LARGE";
    case 415:
      return "UNSUPPORTED_MEDIA_TYPE";
    case 429:
      return "RATE_LIMIT_EXCEEDED";
    case 502:
      return "BAD_GATEWAY";
    default:
      return "INTERNAL_SERVER_ERROR";
  }
}
