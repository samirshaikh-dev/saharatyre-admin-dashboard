import { z } from "zod";
import {
  TYRE_CONDITIONS,
  TYRE_POSITIONS,
  TYRE_SORT_OPTIONS,
  VEHICLE_TYPES,
} from "@/lib/constants/tyres";

const nullableTrimmedString = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => (value ? value : null));

const nullablePositiveInt = (message) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || value === "") {
        return null;
      }
      const num = Number(value);
      return Number.isNaN(num) ? value : num;
    })
    .pipe(z.number().int(message).positive(message).nullable());

const nullableNonNegativeInt = (message) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || value === "") {
        return null;
      }
      const num = Number(value);
      return Number.isNaN(num) ? value : num;
    })
    .pipe(z.number().int(message).min(0, message).nullable());

export const tyreSpecsSchema = z
  .object({
    dotCode: nullableTrimmedString(40),
    cpkmEstimate: nullableTrimmedString(80),
    loadSpeedIndex: nullableTrimmedString(20),
    warranty: nullableTrimmedString(80),
    rimDiameterInch: nullablePositiveInt(
      "Rim diameter must be a positive integer",
    ),
  })
  .optional()
  .nullable()
  .transform((value) => {
    if (!value) return null;
    const cleaned = Object.fromEntries(
      Object.entries(value).filter(([, v]) => v !== null && v !== undefined),
    );
    return Object.keys(cleaned).length > 0 ? cleaned : null;
  });

export const tyreIdSchema = z
  .string()
  .trim()
  .min(2, "Tyre ID must be at least 2 characters")
  .max(128, "Tyre ID must be at most 128 characters")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Tyre ID may only contain letters, numbers, hyphens, and underscores",
  );

export const createTyreSchema = z.object({
  id: tyreIdSchema.optional(),
  brand: z.string().trim().min(1, "Brand is required").max(60),
  model: z.string().trim().min(1, "Model is required").max(100),
  size: z.string().trim().min(2, "Tyre size is required").max(40),
  vehicleType: z.enum(VEHICLE_TYPES),
  position: z.enum(TYRE_POSITIONS).default("front_rear"),
  tubeless: z.boolean().default(true),
  condition: z.enum(TYRE_CONDITIONS).default("new"),
  price: nullablePositiveInt("Price must be a positive whole INR amount"),
  mrp: nullablePositiveInt("MRP must be a positive whole INR amount"),
  offerText: nullableTrimmedString(80),
  inStock: z.boolean().default(true),
  imageUrl: z
    .union([
      z.string().trim().url("Must be a valid URL"),
      z.literal(""),
      z.null(),
      z.undefined(),
    ])
    .transform((value) => (value ? value : null)),
  popularFitment: nullableTrimmedString(160),
  fittingFee: nullableNonNegativeInt(
    "Fitting fee must be a whole INR amount >= 0",
  ),
  specs: tyreSpecsSchema,
});

export const updateTyreSchema = createTyreSchema.omit({ id: true }).partial();

export const listTyresQuerySchema = z.object({
  vehicleType: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return ["bike", "scooty"];
      if (value === "all") return VEHICLE_TYPES;
      return value
        .split(",")
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean);
    })
    .pipe(
      z
        .array(z.enum(VEHICLE_TYPES))
        .min(1, "At least one valid vehicleType is required"),
    ),
  q: z.string().trim().max(100).optional(),
  condition: z.enum(TYRE_CONDITIONS).optional(),
  inStockOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  brand: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) =>
      value
        ? value
            .split(",")
            .map((b) => b.trim())
            .filter(Boolean)
        : undefined,
    ),
  sort: z.enum(TYRE_SORT_OPTIONS).default("featured"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const validateBagSchema = z.object({
  items: z
    .array(
      z.object({
        tyreId: tyreIdSchema,
        quantity: z.coerce.number().int().min(1).max(10),
        includeFitting: z.boolean().default(false),
        clientPrice: z.number().int().nonnegative().nullable().optional(),
      }),
    )
    .min(1, "At least 1 item is required")
    .max(20, "At most 20 items can be validated at once"),
});
