import { eq } from "drizzle-orm";
import { CONFIG } from "@/config/config";
import { getDb } from "@/db";
import { shopConfig } from "@/db/schema";

export const SHOP_CONFIG_SINGLETON_ID = "vapi-main";

export const DEFAULT_SHOP_CONFIG_ROW = {
  id: SHOP_CONFIG_SINGLETON_ID,
  name: "SaharaTyre",
  city: "Vapi, Gujarat",
  whatsappDigits: "918320927182",
  phoneDigits: "+918320927182",
  displayPhone: "+91 83209 27182",
  address:
    "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC, Vapi, Gujarat 396195",
  mapUrl: "https://share.google/5EZf1xR2nxaHTDKNr",
  googleReviewUrl: "https://g.page/r/CesxP4aUFF1iEBM/review",
  openingHours: {
    timeZone: "Asia/Kolkata",
    summary: "Mon – Sat: 7:30 AM – 9:00 PM · Sun: 7:30 AM – 6:00 PM",
    monSat: {
      daysLabel: "Mon – Sat",
      isClosed: false,
      openMinutes: 450,
      closeMinutes: 1260,
      openLabel: "7:30 AM",
      closeLabel: "9:00 PM",
      rangeLabel: "7:30 AM – 9:00 PM",
    },
    sunday: {
      daysLabel: "Sun",
      isClosed: false,
      openMinutes: 450,
      closeMinutes: 1080,
      openLabel: "7:30 AM",
      closeLabel: "6:00 PM",
      rangeLabel: "7:30 AM – 6:00 PM",
    },
    holidayOverrides: [],
  },
  serviceAreas: ["Chala", "GIDC", "Gunjan", "NH-48", "Other"],
  defaultFittingFeeInr: 100,
  freeFittingTyreThreshold: 2,
  bagPaymentNote: "No online payment. Pay at our Vapi shop or on delivery.",
  updatedAt: new Date("2026-12-20T08:00:00.000Z"),
};

export function serializeShopConfig(row) {
  const source = row ?? DEFAULT_SHOP_CONFIG_ROW;
  return {
    name: source.name,
    city: source.city,
    whatsappDigits: source.whatsappDigits,
    phoneDigits: source.phoneDigits,
    displayPhone: source.displayPhone,
    address: source.address,
    mapUrl: source.mapUrl,
    googleReviewUrl: source.googleReviewUrl,
    openingHours: source.openingHours,
    serviceAreas: source.serviceAreas,
    perks: {
      defaultFittingFeeInr: source.defaultFittingFeeInr,
      freeFittingTyreThreshold: source.freeFittingTyreThreshold,
    },
    copy: {
      bagPaymentNote: source.bagPaymentNote,
    },
    updatedAt:
      source.updatedAt instanceof Date
        ? source.updatedAt.toISOString()
        : new Date(source.updatedAt).toISOString(),
  };
}

export async function getShopConfigRow() {
  if (!CONFIG.DATABASE_URL) {
    return DEFAULT_SHOP_CONFIG_ROW;
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(shopConfig)
      .where(eq(shopConfig.id, SHOP_CONFIG_SINGLETON_ID))
      .limit(1);

    return rows[0] ?? DEFAULT_SHOP_CONFIG_ROW;
  } catch {
    return DEFAULT_SHOP_CONFIG_ROW;
  }
}

export async function getShopConfigPayload() {
  const row = await getShopConfigRow();
  return serializeShopConfig(row);
}

/**
 * Computes live open/closed status in Asia/Kolkata (UTC+05:30).
 */
export function computeShopOpenStatus(row, now = new Date()) {
  const config = row ?? DEFAULT_SHOP_CONFIG_ROW;
  const openingHours =
    config.openingHours ?? DEFAULT_SHOP_CONFIG_ROW.openingHours;

  // IST is fixed UTC+05:30 (no DST)
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + IST_OFFSET_MS);

  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(istDate.getUTCDate()).padStart(2, "0");
  const isoDate = `${year}-${month}-${day}`;

  const dayOfWeek = istDate.getUTCDay(); // 0 = Sun, 1..6 = Mon..Sat
  const currentMinutes = istDate.getUTCHours() * 60 + istDate.getUTCMinutes();

  const overrides = Array.isArray(openingHours.holidayOverrides)
    ? openingHours.holidayOverrides
    : [];
  const todayOverride = overrides.find((item) => item?.date === isoDate);

  if (todayOverride?.isClosed) {
    return {
      isOpen: false,
      label: todayOverride.label || "Closed today",
      reason: todayOverride.reason || "holiday",
      serverTime: now.toISOString(),
      nextChangeAt: null,
    };
  }

  const band = dayOfWeek === 0 ? openingHours.sunday : openingHours.monSat;
  const nextDayBand =
    dayOfWeek === 6 ? openingHours.sunday : openingHours.monSat;

  if (!band || band.isClosed) {
    return {
      isOpen: false,
      label: `Closed today · Opens ${nextDayBand?.openLabel ?? "7:30 AM"}`,
      reason: "scheduled_closed",
      serverTime: now.toISOString(),
      nextChangeAt: null,
    };
  }

  const istStartOfDayUtcMs =
    Date.UTC(year, istDate.getUTCMonth(), istDate.getUTCDate()) - IST_OFFSET_MS;

  if (
    currentMinutes >= band.openMinutes &&
    currentMinutes < band.closeMinutes
  ) {
    const closesAt = new Date(istStartOfDayUtcMs + band.closeMinutes * 60_000);
    return {
      isOpen: true,
      label: `Open now · Closes ${band.closeLabel}`,
      reason: null,
      serverTime: now.toISOString(),
      nextChangeAt: closesAt.toISOString(),
    };
  }

  if (currentMinutes < band.openMinutes) {
    const opensAt = new Date(istStartOfDayUtcMs + band.openMinutes * 60_000);
    return {
      isOpen: false,
      label: `Closed · Opens ${band.openLabel}`,
      reason: "outside_hours",
      serverTime: now.toISOString(),
      nextChangeAt: opensAt.toISOString(),
    };
  }

  const tomorrowOpenAt = new Date(
    istStartOfDayUtcMs + (24 * 60 + (nextDayBand?.openMinutes ?? 450)) * 60_000,
  );
  return {
    isOpen: false,
    label: `Closed · Opens ${nextDayBand?.openLabel ?? "7:30 AM"} tomorrow`,
    reason: "outside_hours",
    serverTime: now.toISOString(),
    nextChangeAt: tomorrowOpenAt.toISOString(),
  };
}
