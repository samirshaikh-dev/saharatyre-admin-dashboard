/**
 * CORS configuration for SaharaTyre public API routes.
 *
 * The public JSON API is consumed by the SaharaTyre Expo mobile app and,
 * when explicitly allowlisted, by trusted browser origins. Native mobile
 * clients are not subject to browser CORS, but browser callers are.
 *
 * Security rules (see .agents/skills/api-security/SKILL.md):
 * - Explicit origin allowlist only. Never reflect an arbitrary Origin.
 * - Never use "*" when credentials are enabled.
 * - Echo Access-Control-Allow-Origin only for allowlisted origins.
 * - Handle preflight (OPTIONS) with an explicit method/header allowlist.
 *
 * Configure trusted browser origins via CORS_ALLOWED_ORIGINS (comma-separated),
 * e.g. CORS_ALLOWED_ORIGINS="https://admin.saharatyre.example,https://saharatyre.example"
 */

import { CONFIG } from "./src/config/config.js";
import { normalizeEnvValue } from "./src/lib/env.js";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:8081",
  "http://127.0.0.1:8081",
  "http://localhost:19006",
  "http://127.0.0.1:19006",
];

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
  const origins = configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS;
  return [...new Set(origins.map(normalizeOrigin).filter(Boolean))];
}

export function isOriginAllowed(origin) {
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;
  return getAllowedOrigins().includes(normalized);
}

/**
 * Build CORS headers for a request. Returns an empty object when the request
 * has no Origin header (non-browser / same-origin server call) or when the
 * Origin is not allowlisted. Never reflects a disallowed Origin.
 */
export function getCorsHeaders(request, options = {}) {
  const origin = request?.headers?.get?.("origin");
  if (!origin || !isOriginAllowed(origin)) return {};

  const {
    allowCredentials = false,
    methods = ALLOWED_METHODS,
    headers = ALLOWED_HEADERS,
    exposedHeaders = EXPOSED_HEADERS,
    maxAge = MAX_AGE_SECONDS,
  } = options;

  const corsHeaders = {
    "Access-Control-Allow-Origin": normalizeOrigin(origin),
    "Access-Control-Allow-Methods": methods.join(", "),
    "Access-Control-Allow-Headers": headers.join(", "),
    "Access-Control-Expose-Headers": exposedHeaders.join(", "),
    "Access-Control-Max-Age": String(maxAge),
    Vary: "Origin",
  };

  // Credentials require an explicit allowlisted origin (never "*").
  if (allowCredentials) {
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
 * Always appends `Vary: Origin` so shared caches (e.g. Vercel CDN) do not
 * serve a CORS-less response cached for a non-browser client to an allowlisted
 * browser origin.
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
  appendVaryOrigin(headers);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Handle a CORS preflight request. Returns 204 for allowlisted origins and
 * 403 for disallowed/missing origins. Use as an OPTIONS export in route handlers.
 */
export function handleCorsPreflight(request, options = {}) {
  const origin = request?.headers?.get?.("origin");
  if (!origin || !isOriginAllowed(origin)) {
    return new Response(null, { status: 403, headers: { Vary: "Origin" } });
  }

  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request, options),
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
