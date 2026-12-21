import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { tyres } from "@/db/schema";
import { handleCorsPreflight, withCors } from "@/lib/api/cors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import {
  computeEtag,
  isEtagMatch,
  jsonCreated,
  jsonError,
  jsonOk,
  zodErrorResponse,
} from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/client";
import { generateTyreSlug } from "@/lib/constants/tyres";
import { createTyreSchema, listTyresQuerySchema } from "@/validations/tyre";

function escapeLike(input) {
  return input.replace(/[%_\\]/g, "\\$&");
}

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

export async function GET(request) {
  return withCors(await handleGetTyres(request), request, PUBLIC_CORS);
}

async function handleGetTyres(request) {
  const limited = checkRateLimit(request, {
    bucket: "tyres:list",
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const rawQuery = {
    vehicleType: searchParams.get("vehicleType") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    condition: searchParams.get("condition") ?? undefined,
    inStockOnly: searchParams.get("inStockOnly") ?? undefined,
    brand: searchParams.get("brand") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  };

  const parsed = listTyresQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const { vehicleType, q, condition, inStockOnly, brand, sort, page, limit } =
    parsed.data;

  try {
    const db = getDb();
    const conditions = [];

    if (vehicleType && vehicleType.length > 0) {
      conditions.push(inArray(tyres.vehicleType, vehicleType));
    }

    if (condition) {
      conditions.push(eq(tyres.condition, condition));
    }

    if (inStockOnly) {
      conditions.push(eq(tyres.inStock, true));
    }

    if (brand && brand.length > 0) {
      conditions.push(
        or(...brand.map((b) => ilike(tyres.brand, escapeLike(b)))),
      );
    }

    if (q) {
      const lowered = q.toLowerCase();
      const pattern = `%${escapeLike(q)}%`;
      const searchClauses = [
        ilike(tyres.size, pattern),
        ilike(tyres.brand, pattern),
        ilike(tyres.model, pattern),
        ilike(tyres.popularFitment, pattern),
        sql`CAST(${tyres.condition} AS TEXT) ILIKE ${pattern}`,
      ];
      if (lowered.includes("tubeless")) {
        searchClauses.push(eq(tyres.tubeless, true));
      } else if (
        lowered === "tube" ||
        lowered.includes("tube-type") ||
        lowered.includes("tube type")
      ) {
        searchClauses.push(eq(tyres.tubeless, false));
      }
      conditions.push(or(...searchClauses));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClauses;
    switch (sort) {
      case "price_asc":
        orderByClauses = [
          sql`${tyres.price} ASC NULLS LAST`,
          desc(tyres.inStock),
          asc(tyres.id),
        ];
        break;
      case "price_desc":
        orderByClauses = [
          sql`${tyres.price} DESC NULLS LAST`,
          desc(tyres.inStock),
          asc(tyres.id),
        ];
        break;
      case "updated_desc":
        orderByClauses = [desc(tyres.updatedAt), asc(tyres.id)];
        break;
      default:
        orderByClauses = [
          desc(tyres.inStock),
          desc(tyres.updatedAt),
          asc(tyres.id),
        ];
        break;
    }

    const offset = (page - 1) * limit;

    const [rows, countRows, categoryCounts] = await Promise.all([
      db
        .select()
        .from(tyres)
        .where(whereClause)
        .orderBy(...orderByClauses)
        .limit(limit)
        .offset(offset),
      db
        .select({
          total: sql`count(*)::int`,
          lastUpdate: sql`max(${tyres.updatedAt})`,
        })
        .from(tyres)
        .where(whereClause),
      db
        .select({
          vehicleType: tyres.vehicleType,
          count: sql`count(*)::int`,
        })
        .from(tyres)
        .where(whereClause)
        .groupBy(tyres.vehicleType),
    ]);

    const total = countRows[0]?.total ?? 0;
    const lastUpdateRaw = countRows[0]?.lastUpdate;
    const lastCatalogUpdate = lastUpdateRaw
      ? new Date(lastUpdateRaw).toISOString()
      : null;

    const counts = { all: total, bike: 0, scooty: 0 };
    for (const entry of categoryCounts) {
      counts[entry.vehicleType] = entry.count;
    }

    const data = rows.map(serializeTyre);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const meta = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      counts,
      lastCatalogUpdate,
    };

    const etag = computeEtag({ data, meta });
    const cacheHeaders = {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      ETag: etag,
    };

    if (isEtagMatch(request, etag)) {
      return new Response(null, { status: 304, headers: cacheHeaders });
    }

    return jsonOk(data, { meta, headers: cacheHeaders });
  } catch (err) {
    console.error("[GET /api/tyres] Database error:", err);
    return jsonError("Failed to fetch tyre catalog.", 500);
  }
}

export async function POST(request) {
  const { response: authError } = await requireAdminSession();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createTyreSchema.safeParse(body);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const input = parsed.data;
  const id = input.id || generateTyreSlug(input.brand, input.model, input.size);

  if (!id || id.length < 2) {
    return jsonError(
      "Could not generate a valid tyre slug ID from brand, model, and size.",
      400,
    );
  }

  try {
    const db = getDb();
    const now = new Date();
    const [created] = await db
      .insert(tyres)
      .values({
        id,
        brand: input.brand,
        model: input.model,
        size: input.size,
        vehicleType: input.vehicleType,
        position: input.position,
        tubeless: input.tubeless,
        condition: input.condition,
        price: input.price,
        mrp: input.mrp,
        offerText: input.offerText,
        inStock: input.inStock,
        imageUrl: optimizeCloudinaryUrl(input.imageUrl),
        popularFitment: input.popularFitment,
        fittingFee: input.fittingFee,
        specs: input.specs,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return jsonCreated(serializeTyre(created));
  } catch (err) {
    const pgCode = err?.code ?? err?.cause?.code;
    if (pgCode === "23505") {
      return jsonError(
        `A tyre with ID "${id}" already exists. Choose a different slug.`,
        409,
        { code: "DUPLICATE_TYRE_ID" },
      );
    }
    console.error("[POST /api/tyres] Database error:", err);
    return jsonError("Failed to create tyre listing.", 500);
  }
}
