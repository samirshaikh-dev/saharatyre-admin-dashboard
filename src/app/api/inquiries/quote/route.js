import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { priceQuoteInquiries, tyres } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import {
  jsonCreated,
  jsonError,
  jsonOk,
  zodErrorResponse,
} from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { createQuoteInquirySchema } from "@/validations/inquiry";

export async function GET() {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: priceQuoteInquiries.id,
        type: priceQuoteInquiries.type,
        tyreId: priceQuoteInquiries.tyreId,
        sourceScreen: priceQuoteInquiries.sourceScreen,
        platform: priceQuoteInquiries.platform,
        appVersion: priceQuoteInquiries.appVersion,
        createdAt: priceQuoteInquiries.createdAt,
        tyreBrand: tyres.brand,
        tyreModel: tyres.model,
        tyreSize: tyres.size,
      })
      .from(priceQuoteInquiries)
      .leftJoin(tyres, eq(priceQuoteInquiries.tyreId, tyres.id))
      .orderBy(desc(priceQuoteInquiries.createdAt))
      .limit(100);

    return jsonOk(
      rows.map((row) => ({
        ...row,
        createdAt:
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : new Date(row.createdAt).toISOString(),
      })),
    );
  } catch (err) {
    console.error("[GET /api/inquiries/quote] Database error:", err);
    return jsonError("Failed to load quote inquiries.", 500);
  }
}

const PUBLIC_CORS = { methods: ["POST", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function POST(request) {
  return withCors(await handleCreateQuote(request), request, PUBLIC_CORS);
}

async function handleCreateQuote(request) {
  const limited = checkRateLimit(request, {
    bucket: "inquiries:quote",
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createQuoteInquirySchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const input = parsed.data;
  const quoteId = `qt_${crypto.randomUUID().replace(/-/g, "")}`;
  const now = new Date();

  try {
    const db = getDb();

    // If ask_price references a tyreId, verify it exists (avoid FK error)
    let resolvedTyreId =
      input.type === "ask_price" ? (input.tyreId ?? null) : null;
    if (resolvedTyreId) {
      const existing = await db
        .select({ id: tyres.id })
        .from(tyres)
        .where(eq(tyres.id, resolvedTyreId))
        .limit(1);
      if (!existing[0]) {
        resolvedTyreId = null;
      }
    }

    const [created] = await db
      .insert(priceQuoteInquiries)
      .values({
        id: quoteId,
        type: input.type,
        tyreId: resolvedTyreId,
        sourceScreen: input.sourceScreen ?? null,
        platform: input.clientMeta?.platform ?? null,
        appVersion: input.clientMeta?.appVersion ?? null,
        createdAt: now,
      })
      .returning();

    return jsonCreated(
      {
        id: created.id,
        type: created.type,
        createdAt: created.createdAt.toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[POST /api/inquiries/quote] Database error:", err);
    return jsonError("Failed to log quote inquiry.", 500);
  }
}
