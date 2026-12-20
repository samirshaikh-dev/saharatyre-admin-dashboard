import { z } from "zod";
import { TYRE_CONDITIONS, VEHICLE_TYPES } from "@/lib/constants/tyres";

export const createTyreSchema = z.object({
  name: z.string().trim().min(2, "Tyre name is required").max(120),
  vehicleType: z.enum(VEHICLE_TYPES),
  size: z.string().trim().min(2, "Tyre size is required").max(40),
  condition: z.enum(TYRE_CONDITIONS).default("new"),
  price: z.coerce
    .number()
    .int("Price must be a whole INR amount")
    .positive("Price must be greater than 0"),
  offerText: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  imageUrl: z.string().url("A valid image URL is required"),
  inStock: z.boolean().default(true),
});

export const updateTyreSchema = createTyreSchema.partial();

export const listTyresQuerySchema = z.object({
  vehicleType: z.enum(VEHICLE_TYPES).optional(),
  q: z.string().trim().max(100).optional(),
  inStockOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});
