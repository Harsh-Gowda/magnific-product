CREATE TYPE "product_category" AS ENUM (
  'spot_lights',
  'dot_lights',
  'laser_lights',
  'cob_general',
  'general_lights',
  'surface_lights'
);

CREATE TYPE "shape" AS ENUM (
  'RD',
  'SQ'
);

CREATE TYPE "light_colour" AS ENUM (
  'warm_white_3k',
  'neutral_white_4k',
  'cool_white_6k',
  'natural_white_4k',
  'cct_adjustable'
);

CREATE TYPE "led_brand" AS ENUM (
  'osram',
  'bridgelux',
  'cree',
  'epistar',
  'samsung',
  'edison',
  'everlight',
  'eaglerise'
);

CREATE TYPE "quotation_status" AS ENUM (
  'draft',
  'sent',
  'accepted',
  'revised',
  'cancelled'
);

CREATE TABLE "product" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "model_number" varchar(30) UNIQUE NOT NULL,
  "series_name" varchar(40),
  "category" product_category NOT NULL,
  "led_brand" led_brand,
  "ip_rating" smallint,
  "cri_min" smallint,
  "cri_max" smallint,
  "beam_angle" smallint,
  "warranty_years" smallint DEFAULT 2,
  "has_anti_glare" boolean DEFAULT false,
  "has_dali" boolean DEFAULT false,
  "has_triac_dimming" boolean DEFAULT false,
  "has_cct_remote" boolean DEFAULT false,
  "has_bluetooth" boolean DEFAULT false,
  "ies_available" boolean DEFAULT false,
  "is_tiltable" boolean DEFAULT false,
  "is_shadow_less" boolean DEFAULT false,
  "notes" text,
  "img_url" text,
  "created_at" timestamptz DEFAULT (now())
);

CREATE TABLE "product_variant" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "product_id" uuid NOT NULL,
  "wattage" numeric(5,1) NOT NULL,
  "shape" shape,
  "dim_diameter_mm" numeric(6,1),
  "dim_length_mm" numeric(6,1),
  "dim_width_mm" numeric(6,1),
  "dim_height_mm" numeric(6,1),
  "cutout_diam_mm" numeric(6,1),
  "cutout_length_mm" numeric(6,1),
  "cutout_width_mm" numeric(6,1),
  "lumen_min" integer,
  "lumen_max" integer,
  "voltage_range" varchar(30),
  "extra_specs" jsonb
);

CREATE TABLE "finish" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "name" varchar(40) UNIQUE NOT NULL,
  "group_name" varchar(30),
  "hex_preview" char(7)
);

CREATE TABLE "variant_sku" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "variant_id" uuid NOT NULL,
  "finish_id" uuid NOT NULL,
  "light_colour" light_colour NOT NULL,
  "is_cct_version" boolean NOT NULL DEFAULT false,
  "price_inr" numeric(10,2) NOT NULL,
  "price_label" varchar(30),
  "is_active" boolean DEFAULT true
);

CREATE TABLE "quotation" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "quote_number" varchar(20) UNIQUE NOT NULL,
  "client_name" varchar(100),
  "client_contact" varchar(100),
  "project_name" varchar(150),
  "created_by" varchar(80),
  "status" quotation_status DEFAULT 'draft',
  "discount_pct" numeric(5,2) DEFAULT 0,
  "tax_pct" numeric(5,2) DEFAULT 18,
  "notes" text,
  "created_at" timestamptz DEFAULT (now()),
  "updated_at" timestamptz DEFAULT (now())
);

CREATE TABLE "quotation_line" (
  "id" uuid PRIMARY KEY DEFAULT (gen_random_uuid()),
  "quotation_id" uuid NOT NULL,
  "sku_id" uuid NOT NULL,
  "quantity" integer NOT NULL DEFAULT 1,
  "unit_price" numeric(10,2) NOT NULL,
  "line_discount_pct" numeric(5,2) DEFAULT 0,
  "line_total" numeric(12,2) NOT NULL,
  "sort_order" smallint DEFAULT 0,
  "notes" text
);

CREATE INDEX ON "product" ("category");

CREATE INDEX ON "product" ("series_name");

CREATE INDEX ON "product" ("has_dali", "has_triac_dimming");

CREATE INDEX ON "product_variant" ("product_id");

CREATE UNIQUE INDEX ON "product_variant" ("product_id", "wattage", "shape");

CREATE INDEX ON "product_variant" ("wattage");

CREATE INDEX ON "product_variant" ("lumen_min");

CREATE INDEX ON "variant_sku" ("variant_id");

CREATE INDEX ON "variant_sku" ("finish_id");

CREATE UNIQUE INDEX ON "variant_sku" ("variant_id", "finish_id", "light_colour", "is_cct_version");

CREATE INDEX ON "variant_sku" ("price_inr");

CREATE INDEX ON "variant_sku" ("is_active");

CREATE INDEX ON "quotation" ("status");

CREATE INDEX ON "quotation" ("created_at");

CREATE INDEX ON "quotation" ("client_name");

CREATE INDEX ON "quotation_line" ("quotation_id");

CREATE INDEX ON "quotation_line" ("sku_id");

COMMENT ON COLUMN "product"."model_number" IS 'e.g. LW-SL-629';

COMMENT ON COLUMN "product"."series_name" IS 'e.g. CLASSY, SATURN, DOT';

COMMENT ON COLUMN "product"."ip_rating" IS '20, 33, 44, 65';

COMMENT ON COLUMN "product"."cri_min" IS '80, 90, 95';

COMMENT ON COLUMN "product"."beam_angle" IS 'degrees';

COMMENT ON COLUMN "product"."has_cct_remote" IS '2.4G remote adjustable';

COMMENT ON COLUMN "product_variant"."wattage" IS 'e.g. 3.0, 12.0, 22.0';

COMMENT ON COLUMN "product_variant"."shape" IS 'null = shape-agnostic (e.g. laser strip)';

COMMENT ON COLUMN "product_variant"."dim_diameter_mm" IS 'outer diameter for RD';

COMMENT ON COLUMN "product_variant"."dim_length_mm" IS 'L for SQ or strips';

COMMENT ON COLUMN "product_variant"."dim_width_mm" IS 'W for SQ';

COMMENT ON COLUMN "product_variant"."voltage_range" IS 'e.g. 85-265V 50/60Hz';

COMMENT ON COLUMN "product_variant"."extra_specs" IS 'led_current_ma, driver_notes, etc.';

COMMENT ON COLUMN "finish"."name" IS 'e.g. Rose Gold, Gun Black';

COMMENT ON COLUMN "finish"."group_name" IS 'powder_coated | metallic | stainless';

COMMENT ON COLUMN "finish"."hex_preview" IS '#C9A96E — for swatch in UI';

COMMENT ON COLUMN "variant_sku"."price_label" IS 'DLP, DLP SS, DLP PKW, DLP CCT…';

COMMENT ON COLUMN "variant_sku"."is_active" IS 'soft delete / discontinue';

COMMENT ON COLUMN "quotation"."quote_number" IS 'e.g. LW-2025-0042';

COMMENT ON COLUMN "quotation"."discount_pct" IS 'project-level % discount';

COMMENT ON COLUMN "quotation"."tax_pct" IS 'GST %';

COMMENT ON COLUMN "quotation_line"."unit_price" IS 'snapshot — never recalc from sku';

COMMENT ON COLUMN "quotation_line"."line_total" IS 'qty × unit_price × (1 - discount)';

COMMENT ON COLUMN "quotation_line"."sort_order" IS 'user can reorder lines';

ALTER TABLE "product_variant" ADD FOREIGN KEY ("product_id") REFERENCES "product" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "variant_sku" ADD FOREIGN KEY ("variant_id") REFERENCES "product_variant" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "variant_sku" ADD FOREIGN KEY ("finish_id") REFERENCES "finish" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "quotation_line" ADD FOREIGN KEY ("quotation_id") REFERENCES "quotation" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "quotation_line" ADD FOREIGN KEY ("sku_id") REFERENCES "variant_sku" ("id") DEFERRABLE INITIALLY IMMEDIATE;
