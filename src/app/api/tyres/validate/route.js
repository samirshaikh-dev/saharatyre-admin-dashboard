import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { tyres } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk, zodErrorResponse } from "@/lib/api/response";
import { calculateInquiryTotals } from "@/lib/inquiries/totals";
import { getShopConfigRow } from "@/lib/shop/config";
import { formatInr } from "@/lib/utils/format";
import { validateBagSchema } from "@/validations/tyre";

const PUBLIC_CORS = { methods: ["POST", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function POST(request) {
  return withCors(await handleValidateBag(request), request, PUBLIC_CORS);
}

async function handleValidateBag(request) {
  const limited = checkRateLimit(request, {
    bucket: "tyres:validate",
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = validateBagSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const requestedItems = parsed.data.items;
  const uniqueIds = [...new Set(requestedItems.map((item) => item.tyreId))];

  try {
    const db = getDb();
    const [rows, shopConfigRow] = await Promise.all([
      db.select().from(tyres).where(inArray(tyres.id, uniqueIds)),
      getShopConfigRow(),
    ]);

    const tyreMap = new Map(rows.map((row) => [row.id, row]));
    const warnings = [];
    let valid = true;

    const validatedItems = [];
    const totalsInput = [];

    for (const reqItem of requestedItems) {
      const dbTyre = tyreMap.get(reqItem.tyreId);

      if (!dbTyre) {
        valid = false;
        warnings.push(`Tyre "${reqItem.tyreId}" is no longer available.`);
        validatedItems.push({
          tyreId: reqItem.tyreId,
          exists: false,
          inStock: false,
          priceChanged: false,
          previousPrice: reqItem.clientPrice ?? null,
          currentPrice: null,
          currentMrp: null,
          currentFittingFee: null,
          tyre: null,
        });
        continue;
      }

      const previousPrice =
        reqItem.clientPrice !== undefined ? reqItem.clientPrice : dbTyre.price;
      const priceChanged =
        reqItem.clientPrice !== undefined &&
        reqItem.clientPrice !== dbTyre.price;

      if (!dbTyre.inStock) {
        valid = false;
        warnings.push(
          `${dbTyre.brand} ${dbTyre.model} (${dbTyre.size}) is currently out of stock.`,
        );
      }

      if (priceChanged) {
        valid = false;
        const fromLabel =
          previousPrice !== null ? formatInr(previousPrice) : "Ask Price";
        const toLabel =
          dbTyre.price !== null ? formatInr(dbTyre.price) : "Ask Price";
        warnings.push(
          `Price updated for ${dbTyre.brand} ${dbTyre.model} (${dbTyre.size}): ${fromLabel} → ${toLabel}.`,
        );
      }

      const currentFittingFee =
        dbTyre.fittingFee ?? shopConfigRow.defaultFittingFeeInr;

      validatedItems.push({
        tyreId: dbTyre.id,
        exists: true,
        inStock: dbTyre.inStock,
        priceChanged,
        previousPrice,
        currentPrice: dbTyre.price,
        currentMrp: dbTyre.mrp,
        currentFittingFee,
        tyre: dbTyre.inStock
          ? {
              id: dbTyre.id,
              brand: dbTyre.brand,
              model: dbTyre.model,
              size: dbTyre.size,
              vehicleType: dbTyre.vehicleType,
              position: dbTyre.position,
              tubeless: dbTyre.tubeless,
              condition: dbTyre.condition,
              price: dbTyre.price,
              mrp: dbTyre.mrp,
              offerText: dbTyre.offerText,
              inStock: dbTyre.inStock,
              imageUrl: dbTyre.imageUrl,
              popularFitment: dbTyre.popularFitment,
              fittingFee: dbTyre.fittingFee,
            }
          : null,
      });

      totalsInput.push({
        tyre: dbTyre,
        quantity: reqItem.quantity,
        includeFitting: reqItem.includeFitting,
      });
    }

    const totals = calculateInquiryTotals(totalsInput, shopConfigRow);

    return jsonOk(
      {
        valid,
        items: validatedItems,
        totals,
        warnings,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (err) {
    console.error("[POST /api/tyres/validate] Database error:", err);
    return jsonError("Failed to validate bag items.", 500);
  }
}
