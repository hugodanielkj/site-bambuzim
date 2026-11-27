CREATE TYPE "public"."product_audience" AS ENUM('bebes', 'adultos');--> statement-breakpoint
CREATE TYPE "public"."product_gender" AS ENUM('feminino', 'masculino', 'unissex');--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "audience" "product_audience" DEFAULT 'bebes' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "category" text DEFAULT 'roupas' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "gender" "product_gender" DEFAULT 'unissex' NOT NULL;