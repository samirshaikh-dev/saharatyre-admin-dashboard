/**
 * Server-only admin session utilities.
 * Validates single-owner credentials against server `.env` variables
 * (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) and signs/verifies an HttpOnly cookie
 * using `ADMIN_SESSION_SECRET`.
 */

export const SESSION_COOKIE_NAME = "saharatyre_admin_session";
