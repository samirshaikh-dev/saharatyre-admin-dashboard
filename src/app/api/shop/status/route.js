import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk } from "@/lib/api/response";
import { computeShopOpenStatus, getShopConfigRow } from "@/lib/shop/config";

export async function GET(request) {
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
