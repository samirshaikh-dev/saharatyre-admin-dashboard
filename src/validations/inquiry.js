import { z } from "zod";
import {
  CLIENT_PLATFORMS,
  INQUIRY_STATUSES,
  PAYMENT_METHODS,
  QUOTE_INQUIRY_TYPES,
  QUOTE_SOURCE_SCREENS,
} from "@/lib/constants/tyres";
import { tyreIdSchema } from "@/validations/tyre";

const clientMetaSchema = z
  .object({
    platform: z.enum(CLIENT_PLATFORMS).optional(),
    appVersion: z.string().trim().max(32).optional(),
  })
  .optional();

export const createInquirySchema = z.object({
  items: z
    .array(
      z.object({
        tyreId: tyreIdSchema,
        quantity: z.coerce.number().int().min(1).max(10),
        includeFitting: z.boolean().default(false),
      }),
    )
    .min(1, "At least 1 item is required")
    .max(20, "Maximum 20 items allowed per inquiry"),
  freeFittingAtShop: z.boolean().default(false),
  customer: z.object({
    name: z
      .string()
      .trim()
      .max(100)
      .optional()
      .nullable()
      .transform((value) => (value ? value : null)),
    area: z
      .string()
      .trim()
      .max(60)
      .optional()
      .nullable()
      .transform((value) => (value ? value : null)),
    address: z
      .string()
      .trim()
      .min(10, "Address must be at least 10 characters.")
      .max(500, "Address must be at most 500 characters."),
    paymentMethod: z.enum(PAYMENT_METHODS),
  }),
  clientMeta: clientMetaSchema,
});

export const updateInquiryStatusSchema = z.object({
  status: z.enum(INQUIRY_STATUSES),
});

export const createQuoteInquirySchema = z
  .object({
    type: z.enum(QUOTE_INQUIRY_TYPES),
    tyreId: tyreIdSchema.nullable().optional(),
    sourceScreen: z.enum(QUOTE_SOURCE_SCREENS).optional(),
    clientMeta: clientMetaSchema,
  })
  .superRefine((data, ctx) => {
    if (data.type === "ask_price" && !data.tyreId) {
      ctx.addIssue({
        code: "custom",
        path: ["tyreId"],
        message: "tyreId is required when type is ask_price.",
      });
    }
  });
