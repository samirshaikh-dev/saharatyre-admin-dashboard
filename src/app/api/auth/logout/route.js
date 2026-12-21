import { jsonOk } from "@/lib/api/response";
import { buildSessionCookieOptions } from "@/lib/auth/session";

export async function POST() {
  const response = jsonOk({ authenticated: false });
  response.cookies.set({
    ...buildSessionCookieOptions(0),
    value: "",
  });
  return response;
}
