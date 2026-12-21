import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tyres } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { jsonError, jsonOk, zodErrorResponse } from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/client";
import { tyreIdSchema, updateTyreSchema } from "@/validations/tyre";

function serializeTyre(row) {
  return {
    id: row.id,
    brand: row.brand,
    model: row.model,
    size: row.size,
    vehicleType: row.vehicleType,
    position: row.position,
    tubeless: row.tubeless,
    condition: row.condition,
    price: row.price,
    mrp: row.mrp,
    offerText: row.offerText,
    inStock: row.inStock,
    imageUrl: row.imageUrl,
    popularFitment: row.popularFitment,
    fittingFee: row.fittingFee,
    specs: row.specs ?? null,
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : new Date(row.updatedAt).toISOString(),
  };
}

const PUBLIC_CORS = { methods: ["GET", "OPTIONS"] };

export function OPTIONS(request) {
  return handleCorsPreflight(request, PUBLIC_CORS);
}

export async function GET(request, context) {
  return withCors(await handleGetTyre(request, context), request, PUBLIC_CORS);
}

async function handleGetTyre(request, { params }) {
  const limited = checkRateLimit(request, {
    bucket: "tyres:detail",
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const { id } = await params;
  const parsedId = tyreIdSchema.safeParse(id);
  if (!parsedId.success) {
    return zodErrorResponse(parsedId.error);
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(tyres)
      .where(eq(tyres.id, parsedId.data))
      .limit(1);

    if (!rows[0]) {
      return jsonError("Tyre listing no longer exists.", 404, {
        code: "TYRE_NOT_FOUND",
      });
    }

    return jsonOk(serializeTyre(rows[0]), {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
      },
    });
  } catch (err) {
    console.error("[GET /api/tyres/[id]] Database error:", err);
    return jsonError("Failed to fetch tyre details.", 500);
  }
}

export async function PATCH(request, { params }) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  const { id } = await params;
  const parsedId = tyreIdSchema.safeParse(id);
  if (!parsedId.success) {
    return zodErrorResponse(parsedId.error);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = updateTyreSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  if (Object.keys(parsed.data).length === 0) {
    return jsonError("No fields provided for update.", 400);
  }

  try {
    const db = getDb();
    const updateValues = {
      ...parsed.data,
      ...(parsed.data.imageUrl !== undefined
        ? { imageUrl: optimizeCloudinaryUrl(parsed.data.imageUrl) }
        : {}),
      updatedAt: new Date(),
    };
    const [updated] = await db
      .update(tyres)
      .set(updateValues)
      .where(eq(tyres.id, parsedId.data))
      .returning();

    if (!updated) {
      return jsonError("Tyre listing no longer exists.", 404, {
        code: "TYRE_NOT_FOUND",
      });
    }

    return jsonOk(serializeTyre(updated));
  } catch (err) {
    console.error("[PATCH /api/tyres/[id]] Database error:", err);
    return jsonError("Failed to update tyre listing.", 500);
  }
}

export async function DELETE(_request, { params }) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  const { id } = await params;
  const parsedId = tyreIdSchema.safeParse(id);
  if (!parsedId.success) {
    return zodErrorResponse(parsedId.error);
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(tyres)
      .where(eq(tyres.id, parsedId.data))
      .returning({ id: tyres.id });

    if (!deleted) {
      return jsonError("Tyre listing no longer exists.", 404, {
        code: "TYRE_NOT_FOUND",
      });
    }

    return jsonOk({ id: deleted.id, deleted: true });
  } catch (err) {
    console.error("[DELETE /api/tyres/[id]] Database error:", err);
    return jsonError("Failed to delete tyre listing.", 500);
  }
}
