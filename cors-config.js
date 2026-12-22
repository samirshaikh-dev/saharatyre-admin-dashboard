/**
 * CORS configuration for SaharaTyre public API routes.
 *
 * The public JSON API is consumed by the SaharaTyre Expo mobile app and
 * Expo Web / browser clients. These endpoints are public and unauthenticated
 * (no cookies/credentials), while admin-only routes remain same-origin only.
 *
 * Security rules (see .agents/skills/api-security/SKILL.md):
 * - Never use "*" when credentials are enabled (`allowCredentials: true`).
 * - Never reflect an arbitrary Origin header.
 * - Handle preflight (OPTIONS) with an explicit method/header allowlist.
 *
 * By default (when CORS_ALLOWED_ORIGINS is unset or "*"), public non-credentialed
 * routes allow all origins via `Access-Control-Allow-Origin: *`.
 * To restrict browser access to specific origins, set CORS_ALLOWED_ORIGINS to a
 * comma-separated list, e.g. CORS_ALLOWED_ORIGINS="https://app.saharatyre.in,http://localhost:8081"
 */

import { CONFIG } from "./src/config/config.js";
import { normalizeEnvValue } from "./src/lib/env.js";

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "DELETE", "OPTIONS"];
const ALLOWED_HEADERS = [
  "Content-Type",
  "Accept",
  "If-None-Match",
  "Authorization",
  "Idempotency-Key",
  "X-Requested-With",
];
const EXPOSED_HEADERS = ["ETag", "Retry-After"];
const MAX_AGE_SECONDS = 600;

function parseAllowedOrigins(raw) {
  const normalizedRaw = normalizeEnvValue(raw);
  if (!normalizedRaw) return [];
  return normalizedRaw
    .split(",")
    .map((origin) => normalizeEnvValue(origin))
    .filter(Boolean);
}

function normalizeOrigin(origin) {
  if (!origin || typeof origin !== "string") return null;
  if (origin === "*") return "*";
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getAllowedOrigins() {
  const configured = parseAllowedOrigins(CONFIG.CORS_ALLOWED_ORIGINS);
  if (configured.length === 0) return ["*"];
  const normalized = configured.map(normalizeOrigin).filter(Boolean);
  if (normalized.includes("*")) return ["*"];
  return [...new Set(normalized)];
}

export function isOriginAllowed(origin) {
  const allowed = getAllowedOrigins();
  if (allowed.includes("*")) return true;
  const normalized = normalizeOrigin(origin);
  if (!normalized || normalized === "*") return false;
  return allowed.includes(normalized);
}

/**
 * Build CORS headers for a public API request.
 * - When wildcard ("*") is active and credentials are disabled (default for
 *   public routes), returns `Access-Control-Allow-Origin: *`.
 * - When explicit origins are configured, echoes only allowlisted origins
 *   and never reflects disallowed origins.
 * - Never sends "*" when `allowCredentials` is true.
 */
export function getCorsHeaders(request, options = {}) {
  const {
    allowCredentials = false,
    methods = ALLOWED_METHODS,
    headers = ALLOWED_HEADERS,
    exposedHeaders = EXPOSED_HEADERS,
    maxAge = MAX_AGE_SECONDS,
  } = options;

  const allowed = getAllowedOrigins();
  const isWildcard = allowed.includes("*");
  const origin = request?.headers?.get?.("origin");

  let allowOriginValue = null;
  let varyOrigin = false;

  if (isWildcard && !allowCredentials) {
    allowOriginValue = "*";
  } else if (!isWildcard && origin && isOriginAllowed(origin)) {
    const normalized = normalizeOrigin(origin);
    if (normalized && normalized !== "*") {
      allowOriginValue = normalized;
      varyOrigin = true;
    }
  }

  if (!allowOriginValue) return {};

  const corsHeaders = {
    "Access-Control-Allow-Origin": allowOriginValue,
    "Access-Control-Allow-Methods": methods.join(", "),
    "Access-Control-Allow-Headers": headers.join(", "),
    "Access-Control-Expose-Headers": exposedHeaders.join(", "),
    "Access-Control-Max-Age": String(maxAge),
  };

  if (varyOrigin) {
    corsHeaders.Vary = "Origin";
  }

  // Credentials require an explicit allowlisted origin (never "*").
  if (allowCredentials && allowOriginValue !== "*") {
    corsHeaders["Access-Control-Allow-Credentials"] = "true";
  }

  return corsHeaders;
}

function appendVaryOrigin(headers) {
  const existing = headers.get("Vary");
  if (!existing) {
    headers.set("Vary", "Origin");
    return;
  }
  const values = existing.split(",").map((v) => v.trim().toLowerCase());
  if (!values.includes("origin")) {
    headers.set("Vary", `${existing}, Origin`);
  }
}

/**
 * Apply CORS headers to an existing Response (mutates a copy via Headers).
 */
export function withCors(response, request, options = {}) {
  const corsHeaders = getCorsHeaders(request, options);
  const headers = new Headers(response.headers);

  for (const [key, value] of Object.entries(corsHeaders)) {
    if (key.toLowerCase() === "vary") {
      appendVaryOrigin(headers);
    } else {
      headers.set(key, value);
    }
  }

  if (!getAllowedOrigins().includes("*")) {
    appendVaryOrigin(headers);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Handle a CORS preflight request. Returns 204 when allowed and 403 when
 * explicitly disallowed by a configured origin allowlist.
 */
export function handleCorsPreflight(request, options = {}) {
  const corsHeaders = getCorsHeaders(request, options);
  if (Object.keys(corsHeaders).length === 0) {
    return new Response(null, { status: 403, headers: { Vary: "Origin" } });
  }

  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export const corsConfig = {
  allowedMethods: ALLOWED_METHODS,
  allowedHeaders: ALLOWED_HEADERS,
  exposedHeaders: EXPOSED_HEADERS,
  maxAgeSeconds: MAX_AGE_SECONDS,
  getAllowedOrigins,
  isOriginAllowed,
  getCorsHeaders,
  withCors,
  handleCorsPreflight,
};

export default corsConfig;
