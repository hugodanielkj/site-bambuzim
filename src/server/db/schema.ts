import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { AUDIENCES, GENDERS } from "@/domain/catalog";
import { ITEM_STATUSES, ORDER_STATUSES } from "@/domain/order-status";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const orderStatusEnum = pgEnum("order_status", ORDER_STATUSES);
export const itemStatusEnum = pgEnum("order_item_status", ITEM_STATUSES);
export const cancelReasonEnum = pgEnum("order_cancel_reason", ["expirado", "manual"]);
export const audienceEnum = pgEnum("product_audience", AUDIENCES);
export const genderEnum = pgEnum("product_gender", GENDERS);

/** Peça publicada pela V. Vendida sob demanda: não há controle de estoque. */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    brand: text("brand").notNull().default(""),
    description: text("description").notNull().default(""),
    /** Onde a V vai comprar (visível só no painel). */
    store: text("store").notNull().default(""),
    priceCents: integer("price_cents").notNull(),
    sizes: text("sizes").array().notNull(),
    /** Para quem: bebês ou mamães & papais. */
    audience: audienceEnum("audience").notNull().default("bebes"),
    /** Tipo (slug da taxonomia em domain/catalog.ts). Texto para não exigir migração por tipo novo. */
    category: text("category").notNull().default("roupas"),
    gender: genderEnum("gender").notNull().default("unissex"),
    /**
     * Unidades ainda não vendidas, por tamanho: { "6M": 2, "9M": 3 }.
     * Tamanho ausente = sob demanda (sem limite). Ver domain/stock.ts e ADR 0010.
     */
    stock: jsonb("stock").$type<Record<string, number>>().notNull().default({}),
    isVisible: boolean("is_visible").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("products_price_positive", sql`${t.priceCents} > 0`),
    index("products_visible_created_idx").on(t.isVisible, t.createdAt),
  ],
);

export const productPhotos = pgTable(
  "product_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** Chave base no storage; variantes: `${key}-lg.webp` e `${key}-sm.webp`. */
    storageKey: text("storage_key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("product_photos_product_idx").on(t.productId, t.position)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    publicToken: text("public_token").notNull().unique(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    status: orderStatusEnum("status").notNull().default("aguardando_pagamento"),
    totalCents: integer("total_cents").notNull(),
    paymentReportedAt: timestamp("payment_reported_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    readyAt: timestamp("ready_at", { withTimezone: true }),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    /** Até quando a cliente pode pagar o Pix. Depois disso o pedido expira (cancelado). */
    paymentDueAt: timestamp("payment_due_at", { withTimezone: true })
      .notNull()
      .default(sql`now() + interval '24 hours'`),
    /** Por que foi cancelado: "expirado" (prazo do Pix) ou "manual" (pela V). */
    cancelReason: cancelReasonEnum("cancel_reason"),
    ...timestamps,
  },
  (t) => [
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_status_due_idx").on(t.status, t.paymentDueAt),
  ],
);

/**
 * Linha do pedido. Guarda uma cópia (snapshot) de nome, loja, foto e preço:
 * se a V editar ou apagar a peça depois, o pedido continua íntegro.
 */
export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    brand: text("brand").notNull().default(""),
    store: text("store").notNull().default(""),
    photoKey: text("photo_key"),
    size: text("size").notNull(),
    quantity: integer("quantity").notNull().default(1),
    priceCents: integer("price_cents").notNull(),
    status: itemStatusEnum("status").notNull().default("pendente"),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    index("order_items_order_idx").on(t.orderId),
    index("order_items_status_idx").on(t.status),
  ],
);

/** Ajustes da loja editáveis pela V no painel (uma linha por chave). */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
