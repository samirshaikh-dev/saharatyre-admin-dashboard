import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const vehicleTypeEnum = pgEnum("vehicle_type", [
  "bike",
  "scooty",
  "car",
  "suv",
  "truck",
  "commercial",
]);

export const tyrePositionEnum = pgEnum("tyre_position", [
  "front",
  "rear",
  "front_rear",
]);

export const tyreConditionEnum = pgEnum("tyre_condition", [
  "new",
  "used",
  "remold",
]);

export const inquiryStatusEnum = pgEnum("inquiry_status", [
  "sent_to_whatsapp",
  "confirmed",
  "completed",
  "cancelled",
]);

export const paymentMethodEnum = pgEnum("payment_method", ["cash", "upi"]);

export const quoteInquiryTypeEnum = pgEnum("quote_inquiry_type", [
  "ask_price",
  "size_help",
]);

export const tyres = pgTable(
  "tyres",
  {
    id: text("id").primaryKey(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    size: text("size").notNull(),
    vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
    position: tyrePositionEnum("position").default("front_rear").notNull(),
    tubeless: boolean("tubeless").default(true).notNull(),
    condition: tyreConditionEnum("condition").default("new").notNull(),
    price: integer("price"),
    mrp: integer("mrp"),
    offerText: text("offer_text"),
    inStock: boolean("in_stock").default(true).notNull(),
    imageUrl: text("image_url"),
    popularFitment: text("popular_fitment"),
    fittingFee: integer("fitting_fee"),
    specs: jsonb("specs"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("tyres_vehicle_type_idx").on(table.vehicleType),
    index("tyres_in_stock_idx").on(table.inStock),
    index("tyres_brand_idx").on(table.brand),
    index("tyres_updated_at_idx").on(table.updatedAt),
  ],
);

export const shopConfig = pgTable("shop_config", {
  id: text("id").primaryKey().default("vapi-main"),
  name: text("name").notNull(),
  city: text("city").notNull(),
  whatsappDigits: text("whatsapp_digits").notNull(),
  phoneDigits: text("phone_digits").notNull(),
  displayPhone: text("display_phone").notNull(),
  address: text("address").notNull(),
  mapUrl: text("map_url").notNull(),
  googleReviewUrl: text("google_review_url").notNull(),
  openingHours: jsonb("opening_hours").notNull(),
  serviceAreas: jsonb("service_areas").notNull(),
  defaultFittingFeeInr: integer("default_fitting_fee_inr")
    .default(100)
    .notNull(),
  freeFittingTyreThreshold: integer("free_fitting_tyre_threshold").default(2),
  bagPaymentNote: text("bag_payment_note").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const inquiries = pgTable(
  "inquiries",
  {
    id: text("id").primaryKey(),
    inquiryCode: text("inquiry_code").notNull().unique(),
    status: inquiryStatusEnum("status").default("sent_to_whatsapp").notNull(),
    customerName: text("customer_name"),
    customerArea: text("customer_area"),
    customerAddress: text("customer_address").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    freeFittingAtShop: boolean("free_fitting_at_shop").default(false).notNull(),
    totalTyres: integer("total_tyres").notNull(),
    pricedSubtotal: integer("priced_subtotal").notNull(),
    fittingTotal: integer("fitting_total").notNull(),
    estimatedTotal: integer("estimated_total").notNull(),
    totalSavings: integer("total_savings").notNull(),
    idempotencyKey: text("idempotency_key").unique(),
    platform: text("platform"),
    appVersion: text("app_version"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("inquiries_created_at_idx").on(table.createdAt),
    index("inquiries_status_idx").on(table.status),
  ],
);

export const inquiryItems = pgTable(
  "inquiry_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inquiryId: text("inquiry_id")
      .notNull()
      .references(() => inquiries.id, { onDelete: "cascade" }),
    tyreId: text("tyre_id").references(() => tyres.id, {
      onDelete: "set null",
    }),
    brandSnapshot: text("brand_snapshot").notNull(),
    modelSnapshot: text("model_snapshot").notNull(),
    sizeSnapshot: text("size_snapshot").notNull(),
    conditionSnapshot: tyreConditionEnum("condition_snapshot").notNull(),
    unitPriceSnapshot: integer("unit_price_snapshot"),
    unitMrpSnapshot: integer("unit_mrp_snapshot"),
    quantity: integer("quantity").notNull(),
    includeFitting: boolean("include_fitting").default(false).notNull(),
  },
  (table) => [index("inquiry_items_inquiry_id_idx").on(table.inquiryId)],
);

export const priceQuoteInquiries = pgTable(
  "price_quote_inquiries",
  {
    id: text("id").primaryKey(),
    type: quoteInquiryTypeEnum("type").notNull(),
    tyreId: text("tyre_id").references(() => tyres.id, {
      onDelete: "set null",
    }),
    sourceScreen: text("source_screen"),
    platform: text("platform"),
    appVersion: text("app_version"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("price_quote_inquiries_created_at_idx").on(table.createdAt),
  ],
);
