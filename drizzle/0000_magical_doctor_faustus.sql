CREATE TYPE "public"."inquiry_status" AS ENUM('sent_to_whatsapp', 'confirmed', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'upi');--> statement-breakpoint
CREATE TYPE "public"."quote_inquiry_type" AS ENUM('ask_price', 'size_help');--> statement-breakpoint
CREATE TYPE "public"."tyre_condition" AS ENUM('new', 'used', 'remold');--> statement-breakpoint
CREATE TYPE "public"."tyre_position" AS ENUM('front', 'rear', 'front_rear');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('bike', 'scooty', 'car', 'suv', 'truck', 'commercial');--> statement-breakpoint
CREATE TABLE "inquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"inquiry_code" text NOT NULL,
	"status" "inquiry_status" DEFAULT 'sent_to_whatsapp' NOT NULL,
	"customer_name" text,
	"customer_area" text,
	"customer_address" text NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"free_fitting_at_shop" boolean DEFAULT false NOT NULL,
	"total_tyres" integer NOT NULL,
	"priced_subtotal" integer NOT NULL,
	"fitting_total" integer NOT NULL,
	"estimated_total" integer NOT NULL,
	"total_savings" integer NOT NULL,
	"idempotency_key" text,
	"platform" text,
	"app_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inquiries_inquiry_code_unique" UNIQUE("inquiry_code"),
	CONSTRAINT "inquiries_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "inquiry_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inquiry_id" text NOT NULL,
	"tyre_id" text,
	"brand_snapshot" text NOT NULL,
	"model_snapshot" text NOT NULL,
	"size_snapshot" text NOT NULL,
	"condition_snapshot" "tyre_condition" NOT NULL,
	"unit_price_snapshot" integer,
	"unit_mrp_snapshot" integer,
	"quantity" integer NOT NULL,
	"include_fitting" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_quote_inquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "quote_inquiry_type" NOT NULL,
	"tyre_id" text,
	"source_screen" text,
	"platform" text,
	"app_version" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shop_config" (
	"id" text PRIMARY KEY DEFAULT 'vapi-main' NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"whatsapp_digits" text NOT NULL,
	"phone_digits" text NOT NULL,
	"display_phone" text NOT NULL,
	"address" text NOT NULL,
	"map_url" text NOT NULL,
	"google_review_url" text NOT NULL,
	"opening_hours" jsonb NOT NULL,
	"service_areas" jsonb NOT NULL,
	"default_fitting_fee_inr" integer DEFAULT 100 NOT NULL,
	"free_fitting_tyre_threshold" integer DEFAULT 2,
	"bag_payment_note" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tyres" (
	"id" text PRIMARY KEY NOT NULL,
	"brand" text NOT NULL,
	"model" text NOT NULL,
	"size" text NOT NULL,
	"vehicle_type" "vehicle_type" NOT NULL,
	"position" "tyre_position" DEFAULT 'front_rear' NOT NULL,
	"tubeless" boolean DEFAULT true NOT NULL,
	"condition" "tyre_condition" DEFAULT 'new' NOT NULL,
	"price" integer,
	"mrp" integer,
	"offer_text" text,
	"in_stock" boolean DEFAULT true NOT NULL,
	"image_url" text,
	"popular_fitment" text,
	"fitting_fee" integer,
	"specs" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inquiry_items" ADD CONSTRAINT "inquiry_items_inquiry_id_inquiries_id_fk" FOREIGN KEY ("inquiry_id") REFERENCES "public"."inquiries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inquiry_items" ADD CONSTRAINT "inquiry_items_tyre_id_tyres_id_fk" FOREIGN KEY ("tyre_id") REFERENCES "public"."tyres"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_quote_inquiries" ADD CONSTRAINT "price_quote_inquiries_tyre_id_tyres_id_fk" FOREIGN KEY ("tyre_id") REFERENCES "public"."tyres"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inquiries_created_at_idx" ON "inquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "inquiries_status_idx" ON "inquiries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "inquiry_items_inquiry_id_idx" ON "inquiry_items" USING btree ("inquiry_id");--> statement-breakpoint
CREATE INDEX "price_quote_inquiries_created_at_idx" ON "price_quote_inquiries" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "tyres_vehicle_type_idx" ON "tyres" USING btree ("vehicle_type");--> statement-breakpoint
CREATE INDEX "tyres_in_stock_idx" ON "tyres" USING btree ("in_stock");--> statement-breakpoint
CREATE INDEX "tyres_brand_idx" ON "tyres" USING btree ("brand");--> statement-breakpoint
CREATE INDEX "tyres_updated_at_idx" ON "tyres" USING btree ("updated_at");