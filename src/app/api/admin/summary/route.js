import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { inquiries, tyres } from "@/db/schema";
import { jsonError, jsonOk } from "@/lib/api/response";
import { requireAdminSession } from "@/lib/auth/session";
import { computeShopOpenStatus, getShopConfigRow } from "@/lib/shop/config";

export async function GET() {
  const { session, response: authError } = await requireAdminSession();
  if (authError) return authError;

  try {
    const db = getDb();

    const [tyreGroupCounts, unreadRows, shopConfigRow] = await Promise.all([
      db
        .select({
          vehicleType: tyres.vehicleType,
          count: sql`count(*)::int`,
        })
        .from(tyres)
        .groupBy(tyres.vehicleType),
      db
        .select({
          count: sql`count(*)::int`,
        })
        .from(inquiries)
        .where(eq(inquiries.status, "sent_to_whatsapp")),
      getShopConfigRow(),
    ]);

    const rawCounts = {
      bike: 0,
      scooty: 0,
      car: 0,
      suv: 0,
      truck: 0,
      commercial: 0,
    };

    for (const row of tyreGroupCounts) {
      if (row.vehicleType in rawCounts) {
        rawCounts[row.vehicleType] = row.count;
      }
    }

    const counts = {
      bike: rawCounts.bike,
      scooty: rawCounts.scooty,
      car: rawCounts.car + rawCounts.suv,
      truck: rawCounts.truck,
      commercial: rawCounts.commercial,
    };

    const newInquiries = unreadRows[0]?.count ?? 0;
    const shopStatus = computeShopOpenStatus(shopConfigRow, new Date());

    return jsonOk(
      {
        counts,
        newInquiries,
        shopStatus: {
          isOpen: shopStatus.isOpen,
          label: shopStatus.label,
        },
        shopName: shopConfigRow.name,
        shopCity: shopConfigRow.city,
        adminEmail: session.sub,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[GET /api/admin/summary] Error:", err);
    return jsonError("Failed to load admin summary.", 500);
  }
}
