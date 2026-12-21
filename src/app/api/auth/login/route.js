import { z } from "zod";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk, zodErrorResponse } from "@/lib/api/response";
import {
  buildSessionCookieOptions,
  signSessionToken,
  verifyAdminCredentials,
} from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(160),
  password: z.string().min(1, "Password is required").max(200),
});

export async function POST(request) {
  const limited = checkRateLimit(request, {
    bucket: "auth:login",
    limit: 10,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  let isValid = false;
  try {
    isValid = verifyAdminCredentials(parsed.data.email, parsed.data.password);
  } catch (err) {
    console.error("[auth/login] Missing admin env configuration:", err.message);
    return jsonError(
      "Admin authentication is not configured on the server.",
      500,
    );
  }

  if (!isValid) {
    return jsonError("Invalid email or password.", 401, {
      code: "INVALID_CREDENTIALS",
    });
  }

  const token = signSessionToken(parsed.data.email.toLowerCase());
  const response = jsonOk({
    authenticated: true,
    email: parsed.data.email.toLowerCase(),
  });
  response.cookies.set({
    ...buildSessionCookieOptions(),
    value: token,
  });
  return response;
}
