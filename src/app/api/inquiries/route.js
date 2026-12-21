import crypto from "node:crypto";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { inquiries, inquiryItems, tyres } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import {
  jsonCreated,
  jsonError,
  jsonOk,
  zodErrorResponse,
} from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import {
  calculateInquiryTotals,
  formatWhatsAppInquiryMessage,
  generateInquiryCode,
} from "@/lib/inquiries/totals";
import { getShopConfigRow } from "@/lib/shop/config";
import { createInquirySchema } from "@/validations/inquiry";

const IDEMPOTENCY_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const PUBLIC_CORS = { methods: ["POST", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function GET() {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  try {
    const db = getDb();
    const recentInquiries = await db
      .select()
      .from(inquiries)
      .orderBy(desc(inquiries.createdAt))
      .limit(100);

    if (recentInquiries.length === 0) {
      return jsonOk([]);
    }

    const inquiryIds = recentInquiries.map((inq) => inq.id);
    const items = await db
      .select()
      .from(inquiryItems)
      .where(inArray(inquiryItems.inquiryId, inquiryIds));

    const itemsByInquiryId = new Map();
    for (const item of items) {
      const list = itemsByInquiryId.get(item.inquiryId) ?? [];
      list.push(item);
      itemsByInquiryId.set(item.inquiryId, list);
    }

    const data = recentInquiries.map((inq) => ({
      ...inq,
      createdAt:
        inq.createdAt instanceof Date
          ? inq.createdAt.toISOString()
          : new Date(inq.createdAt).toISOString(),
      items: itemsByInquiryId.get(inq.id) ?? [],
    }));

    return jsonOk(data);
  } catch (err) {
    console.error("[GET /api/inquiries] Database error:", err);
    return jsonError("Failed to load inquiries.", 500);
  }
}

export async function POST(request) {
  return withCors(await handleCreateInquiry(request), request, PUBLIC_CORS);
}

async function handleCreateInquiry(request) {
  const perMinuteLimit = checkRateLimit(request, {
    bucket: "inquiries:create:min",
    limit: 10,
    windowMs: 60_000,
  });
  if (perMinuteLimit) return perMinuteLimit;

  const perHourLimit = checkRateLimit(request, {
    bucket: "inquiries:create:hr",
    limit: 30,
    windowMs: 60 * 60_000,
  });
  if (perHourLimit) return perHourLimit;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const input = parsed.data;
  const rawIdempotencyKey = request.headers.get("idempotency-key")?.trim();
  const idempotencyKey =
    rawIdempotencyKey && rawIdempotencyKey.length <= 128
      ? rawIdempotencyKey
      : null;

  try {
    const db = getDb();

    // 1. Check idempotency key within 10-minute window
    if (idempotencyKey) {
      const existingRows = await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.idempotencyKey, idempotencyKey))
        .limit(1);

      const existing = existingRows[0];
      if (
        existing &&
        Date.now() - new Date(existing.createdAt).getTime() <=
          IDEMPOTENCY_WINDOW_MS
      ) {
        const existingItems = await db
          .select()
          .from(inquiryItems)
          .where(eq(inquiryItems.inquiryId, existing.id));

        const resolvedFromSnapshot = existingItems.map((item) => ({
          quantity: item.quantity,
          includeFitting: item.includeFitting,
          tyre: {
            brand: item.brandSnapshot,
            model: item.modelSnapshot,
            size: item.sizeSnapshot,
            price: item.unitPriceSnapshot,
            mrp: item.unitMrpSnapshot,
          },
        }));

        const totals = {
          totalTyres: existing.totalTyres,
          pricedSubtotal: existing.pricedSubtotal,
          mrpTotal: existing.pricedSubtotal + existing.totalSavings,
          fittingTotal: existing.fittingTotal,
          estimatedTotal: existing.estimatedTotal,
          totalSavings: existing.totalSavings,
          hasQuoteOnlyItems: existingItems.some(
            (i) => !i.unitPriceSnapshot || i.unitPriceSnapshot <= 0,
          ),
          qualifiesForFreeFitting:
            existing.fittingTotal === 0 && existing.totalTyres >= 2,
        };

        const whatsappMessage = formatWhatsAppInquiryMessage({
          inquiryCode: existing.inquiryCode,
          resolvedItems: resolvedFromSnapshot,
          totals,
          freeFittingAtShop: existing.freeFittingAtShop,
          customer: {
            name: existing.customerName,
            area: existing.customerArea,
            address: existing.customerAddress,
            paymentMethod: existing.paymentMethod,
          },
        });

        return jsonCreated(
          {
            id: existing.id,
            inquiryCode: existing.inquiryCode,
            status: existing.status,
            totals,
            whatsappMessage,
            createdAt:
              existing.createdAt instanceof Date
                ? existing.createdAt.toISOString()
                : new Date(existing.createdAt).toISOString(),
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
    }

    // 2. Batch lookup requested tyres + shop config
    const uniqueTyreIds = [...new Set(input.items.map((i) => i.tyreId))];
    const [tyreRows, shopConfigRow] = await Promise.all([
      db.select().from(tyres).where(inArray(tyres.id, uniqueTyreIds)),
      getShopConfigRow(),
    ]);

    const tyreMap = new Map(tyreRows.map((row) => [row.id, row]));
    const missingIds = uniqueTyreIds.filter((id) => !tyreMap.has(id));
    if (missingIds.length > 0) {
      return jsonError(
        `One or more tyres were not found: ${missingIds.join(", ")}.`,
        404,
        { code: "TYRE_NOT_FOUND" },
      );
    }

    // Validate area against configured serviceAreas if provided
    if (
      input.customer.area &&
      Array.isArray(shopConfigRow.serviceAreas) &&
      shopConfigRow.serviceAreas.length > 0 &&
      !shopConfigRow.serviceAreas.includes(input.customer.area)
    ) {
      return jsonError(
        `Invalid service area "${input.customer.area}". Allowed areas: ${shopConfigRow.serviceAreas.join(", ")}.`,
        400,
        { code: "VALIDATION_ERROR" },
      );
    }

    const resolvedItems = input.items.map((item) => ({
      tyre: tyreMap.get(item.tyreId),
      quantity: item.quantity,
      includeFitting: item.includeFitting,
    }));

    const totals = calculateInquiryTotals(resolvedItems, shopConfigRow);
    const now = new Date();
    const inquiryId = `inq_${crypto.randomUUID().replace(/-/g, "")}`;
    const inquiryCode = generateInquiryCode(now);

    const [createdInquiry] = await db
      .insert(inquiries)
      .values({
        id: inquiryId,
        inquiryCode,
        status: "sent_to_whatsapp",
        customerName: input.customer.name,
        customerArea: input.customer.area,
        customerAddress: input.customer.address,
        paymentMethod: input.customer.paymentMethod,
        freeFittingAtShop: input.freeFittingAtShop,
        totalTyres: totals.totalTyres,
        pricedSubtotal: totals.pricedSubtotal,
        fittingTotal: totals.fittingTotal,
        estimatedTotal: totals.estimatedTotal,
        totalSavings: totals.totalSavings,
        idempotencyKey,
        platform: input.clientMeta?.platform ?? null,
        appVersion: input.clientMeta?.appVersion ?? null,
        createdAt: now,
      })
      .returning();

    await db.insert(inquiryItems).values(
      resolvedItems.map((entry) => ({
        inquiryId: createdInquiry.id,
        tyreId: entry.tyre.id,
        brandSnapshot: entry.tyre.brand,
        modelSnapshot: entry.tyre.model,
        sizeSnapshot: entry.tyre.size,
        conditionSnapshot: entry.tyre.condition,
        unitPriceSnapshot: entry.tyre.price,
        unitMrpSnapshot: entry.tyre.mrp,
        quantity: entry.quantity,
        includeFitting: entry.includeFitting,
      })),
    );

    const whatsappMessage = formatWhatsAppInquiryMessage({
      inquiryCode: createdInquiry.inquiryCode,
      resolvedItems,
      totals,
      freeFittingAtShop: createdInquiry.freeFittingAtShop,
      customer: input.customer,
    });

    return jsonCreated(
      {
        id: createdInquiry.id,
        inquiryCode: createdInquiry.inquiryCode,
        status: createdInquiry.status,
        totals,
        whatsappMessage,
        createdAt: createdInquiry.createdAt.toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[POST /api/inquiries] Database error:", err);
    return jsonError("Failed to record order inquiry.", 500);
  }
}
