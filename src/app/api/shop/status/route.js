import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk } from "@/lib/api/response";
import { computeShopOpenStatus, getShopConfigRow } from "@/lib/shop/config";

const PUBLIC_CORS = { methods: ["GET", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function GET(request) {
  return withCors(await handleGetShopStatus(request), request, PUBLIC_CORS);
}

async function handleGetShopStatus(request) {
  const limited = checkRateLimit(request, {
    bucket: "shop:status",
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const row = await getShopConfigRow();
    const status = computeShopOpenStatus(row, new Date());

    return jsonOk(status, {
      headers: {
        "Cache-Control": "public, max-age=30",
      },
    });
  } catch (err) {
    console.error("[GET /api/shop/status] Error:", err);
    return jsonError("Failed to compute shop status.", 500);
  }
}
