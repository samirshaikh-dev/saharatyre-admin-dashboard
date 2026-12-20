import {
  boolean,
  index,
  integer,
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

export const tyreConditionEnum = pgEnum("tyre_condition", [
  "new",
  "used",
  "remold",
]);

export const tyres = pgTable(
  "tyres",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    vehicleType: vehicleTypeEnum("vehicle_type").notNull(),
    size: text("size").notNull(),
    condition: tyreConditionEnum("condition").default("new").notNull(),
    price: integer("price").notNull(),
    offerText: text("offer_text"),
    imageUrl: text("image_url").notNull(),
    inStock: boolean("in_stock").default(true).notNull(),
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
  ],
);
