import crypto from "node:crypto";
import { cookies } from "next/headers";
import { jsonError } from "@/lib/api/response";
import { getEnv } from "@/lib/env";

/**
 * Server-only admin session utilities.
 * Validates single-owner credentials against server `.env` variables
 * (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) and signs/verifies an HttpOnly cookie
 * using `ADMIN_SESSION_SECRET`.
 */

export const SESSION_COOKIE_NAME = "saharatyre_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSessionSecret() {
  const secret = getEnv("ADMIN_SESSION_SECRET");
  if (!secret || secret.length < 16) {
    throw new Error(
      "ADMIN_SESSION_SECRET environment variable must be configured (min 16 chars).",
    );
  }
  return secret;
}

export function verifyAdminCredentials(email, password) {
  const expectedEmail = getEnv("ADMIN_EMAIL");
  const expectedPassword = getEnv("ADMIN_PASSWORD");

  if (!expectedEmail || !expectedPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be configured.",
    );
  }

  const normalizedInputEmail = String(email ?? "")
    .trim()
    .toLowerCase();
  const normalizedExpectedEmail = expectedEmail.trim().toLowerCase();

  return (
    safeEqual(normalizedInputEmail, normalizedExpectedEmail) &&
    safeEqual(String(password ?? ""), expectedPassword)
  );
}

export function signSessionToken(email) {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: email,
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    }),
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  let secret;
  try {
    secret = getSessionSecret();
  } catch {
    return null;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (!decoded?.sub || typeof decoded.exp !== "number") return null;
    if (decoded.exp <= Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function buildSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv("NODE_ENV") === "production",
    path: "/",
    maxAge,
  };
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    return {
      session: null,
      response: jsonError("Admin authentication required.", 401, {
        code: "UNAUTHORIZED",
      }),
    };
  }
  return { session, response: null };
}
