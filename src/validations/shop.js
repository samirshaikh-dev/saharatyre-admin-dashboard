import { z } from "zod";

const scheduleBandSchema = z.object({
  daysLabel: z.string().trim().min(1).max(40),
  isClosed: z.boolean().default(false),
  openMinutes: z.coerce.number().int().min(0).max(1439),
  closeMinutes: z.coerce.number().int().min(1).max(1440),
  openLabel: z.string().trim().min(1).max(20),
  closeLabel: z.string().trim().min(1).max(20),
  rangeLabel: z.string().trim().min(1).max(40),
});

const holidayOverrideSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  label: z.string().trim().min(1).max(100),
  reason: z.string().trim().max(40).default("holiday"),
  isClosed: z.boolean().default(true),
});

export const updateShopConfigSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(80),
    whatsappDigits: z
      .string()
      .trim()
      .regex(/^\d{10,15}$/, "WhatsApp digits must be 10-15 digits without +"),
    phoneDigits: z
      .string()
      .trim()
      .regex(/^\+?\d{10,15}$/, "Phone digits must be E.164 format"),
    displayPhone: z.string().trim().min(6).max(30),
    address: z.string().trim().min(10).max(300),
    mapUrl: z.string().trim().url(),
    googleReviewUrl: z.string().trim().url(),
    openingHours: z.object({
      timeZone: z.string().trim().min(3).max(60).default("Asia/Kolkata"),
      summary: z.string().trim().min(3).max(160),
      monSat: scheduleBandSchema,
      sunday: scheduleBandSchema,
      holidayOverrides: z.array(holidayOverrideSchema).max(30).optional(),
    }),
    serviceAreas: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
    defaultFittingFeeInr: z.coerce.number().int().min(0).max(5000),
    freeFittingTyreThreshold: z
      .union([z.number(), z.string(), z.null(), z.undefined()])
      .transform((v) => {
        if (v === null || v === undefined || v === "") return null;
        const n = Number(v);
        return Number.isNaN(n) ? v : n;
      })
      .pipe(z.number().int().min(0).max(20).nullable()),
    bagPaymentNote: z.string().trim().min(4).max(200),
  })
  .partial();
