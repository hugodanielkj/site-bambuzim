CREATE TYPE "public"."order_cancel_reason" AS ENUM('expirado', 'manual');--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_due_at" timestamp with time zone DEFAULT now() + interval '24 hours' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "cancel_reason" "order_cancel_reason";--> statement-breakpoint
CREATE INDEX "orders_status_due_idx" ON "orders" USING btree ("status","payment_due_at");--> statement-breakpoint
-- Pedidos já existentes: prazo de 24h a partir da criação (e não a partir de agora).
UPDATE "orders" SET "payment_due_at" = "created_at" + interval '24 hours';--> statement-breakpoint
-- Pedidos já cancelados antes desta versão foram cancelados pela V.
UPDATE "orders" SET "cancel_reason" = 'manual' WHERE "status" = 'cancelado';
