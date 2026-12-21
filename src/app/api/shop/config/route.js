import { getDb } from "@/db";
import { shopConfig } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import {
  computeEtag,
  isEtagMatch,
  jsonError,
  jsonOk,
  zodErrorResponse,
} from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import {
  DEFAULT_SHOP_CONFIG_ROW,
  getShopConfigRow,
  SHOP_CONFIG_SINGLETON_ID,
  serializeShopConfig,
} from "@/lib/shop/config";
import { updateShopConfigSchema } from "@/validations/shop";

const PUBLIC_CORS = { methods: ["GET", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function GET(request) {
  return withCors(await handleGetShopConfig(request), request, PUBLIC_CORS);
}

async function handleGetShopConfig(request) {
  const limited = checkRateLimit(request, {
    bucket: "shop:config",
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return limited;

  try {
    const row = await getShopConfigRow();
    const data = serializeShopConfig(row);
    const etag = computeEtag(data);
    const headers = {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      ETag: etag,
    };

    if (isEtagMatch(request, etag)) {
      return new Response(null, { status: 304, headers });
    }

    return jsonOk(data, { headers });
  } catch (err) {
    console.error("[GET /api/shop/config] Error:", err);
    return jsonError("Failed to fetch shop configuration.", 500);
  }
}

export async function PATCH(request) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = updateShopConfigSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("No fields provided for update.", 400);
  }

  try {
    const db = getDb();
    const existing = await getShopConfigRow();
    const now = new Date();

    const merged = {
      id: SHOP_CONFIG_SINGLETON_ID,
      name: parsed.data.name ?? existing.name ?? DEFAULT_SHOP_CONFIG_ROW.name,
      city: parsed.data.city ?? existing.city ?? DEFAULT_SHOP_CONFIG_ROW.city,
      whatsappDigits:
        parsed.data.whatsappDigits ??
        existing.whatsappDigits ??
        DEFAULT_SHOP_CONFIG_ROW.whatsappDigits,
      phoneDigits:
        parsed.data.phoneDigits ??
        existing.phoneDigits ??
        DEFAULT_SHOP_CONFIG_ROW.phoneDigits,
      displayPhone:
        parsed.data.displayPhone ??
        existing.displayPhone ??
        DEFAULT_SHOP_CONFIG_ROW.displayPhone,
      address:
        parsed.data.address ??
        existing.address ??
        DEFAULT_SHOP_CONFIG_ROW.address,
      mapUrl:
        parsed.data.mapUrl ?? existing.mapUrl ?? DEFAULT_SHOP_CONFIG_ROW.mapUrl,
      googleReviewUrl:
        parsed.data.googleReviewUrl ??
        existing.googleReviewUrl ??
        DEFAULT_SHOP_CONFIG_ROW.googleReviewUrl,
      openingHours:
        parsed.data.openingHours ??
        existing.openingHours ??
        DEFAULT_SHOP_CONFIG_ROW.openingHours,
      serviceAreas:
        parsed.data.serviceAreas ??
        existing.serviceAreas ??
        DEFAULT_SHOP_CONFIG_ROW.serviceAreas,
      defaultFittingFeeInr:
        parsed.data.defaultFittingFeeInr ??
        existing.defaultFittingFeeInr ??
        DEFAULT_SHOP_CONFIG_ROW.defaultFittingFeeInr,
      freeFittingTyreThreshold:
        parsed.data.freeFittingTyreThreshold !== undefined
          ? parsed.data.freeFittingTyreThreshold
          : existing.freeFittingTyreThreshold,
      bagPaymentNote:
        parsed.data.bagPaymentNote ??
        existing.bagPaymentNote ??
        DEFAULT_SHOP_CONFIG_ROW.bagPaymentNote,
      updatedAt: now,
    };

    const [saved] = await db
      .insert(shopConfig)
      .values(merged)
      .onConflictDoUpdate({
        target: shopConfig.id,
        set: {
          name: merged.name,
          city: merged.city,
          whatsappDigits: merged.whatsappDigits,
          phoneDigits: merged.phoneDigits,
          displayPhone: merged.displayPhone,
          address: merged.address,
          mapUrl: merged.mapUrl,
          googleReviewUrl: merged.googleReviewUrl,
          openingHours: merged.openingHours,
          serviceAreas: merged.serviceAreas,
          defaultFittingFeeInr: merged.defaultFittingFeeInr,
          freeFittingTyreThreshold: merged.freeFittingTyreThreshold,
          bagPaymentNote: merged.bagPaymentNote,
          updatedAt: now,
        },
      })
      .returning();

    return jsonOk(serializeShopConfig(saved));
  } catch (err) {
    console.error("[PATCH /api/shop/config] Database error:", err);
    return jsonError("Failed to update shop configuration.", 500);
  }
}
