import { randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { z } from "zod";
import { generateOrderCode, generatePublicToken } from "@/domain/order-code";
import {
  assertTransition,
  isPaid,
  statusAfterItemsChange,
  type ItemStatus,
  type OrderStatus,
} from "@/domain/order-status";
import { computeDueAt, isPastDue } from "@/domain/payment-deadline";
import { normalizeBrPhone } from "@/domain/phone";
import { buildShoppingList, type ShoppingStore } from "@/domain/shopping-list";
import { normalizeSize } from "@/domain/sizes";
import { db, type Transaction } from "../db/client";
import { orderItems, orders, products, productPhotos } from "../db/schema";
import { UserFacingError } from "../errors";
import { assertAvailable, expireOverdueOrders, moveStock } from "./reservations";
import { getStoreSettings } from "./settings.service";

// A expiração mora em reservations.ts (compartilhada com a vitrine); reexportada aqui.
export { expireOverdueOrders };

export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderWithItems = Order & { items: OrderItem[] };

const MAX_LINES = 30;

/**
 * Ordem fixa das peças de um pedido. Itens são inseridos juntos (mesmo created_at),
 * então sem desempate o Postgres pode devolvê-los em outra ordem após um UPDATE —
 * e o botão que a V ia tocar "pularia" para outra peça.
 */
const STABLE_ITEM_ORDER = [
  asc(orderItems.createdAt),
  asc(orderItems.productName),
  asc(orderItems.size),
  asc(orderItems.id),
] as const;
const MAX_QUANTITY = 10;

// ---------------------------------------------------------------------------
// Checkout (cliente)
// ---------------------------------------------------------------------------

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Conte seu nome").max(80),
  customerPhone: z.string().transform((v, ctx) => {
    const phone = normalizeBrPhone(v);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "WhatsApp inválido. Use DDD + número." });
      return z.NEVER;
    }
    return phone;
  }),
  items: z
    .array(
      z.object({
        productId: z.uuid(),
        size: z.string().min(1).max(20).transform(normalizeSize),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
      }),
    )
    .min(1, "Sua sacola está vazia")
    .max(MAX_LINES),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;

/**
 * Cria o pedido. Preço, nome e loja vêm SEMPRE do banco, nunca do navegador.
 * Como a venda é sob demanda, não há reserva de estoque.
 */
export async function createOrder(
  raw: CheckoutInput,
): Promise<{ publicToken: string; code: string }> {
  const input = checkoutSchema.parse(raw);

  const settings = await getStoreSettings();
  if (!settings.ordersOpen) {
    throw new UserFacingError("Os pedidos desta rodada já foram encerrados. Até a próxima! 💛");
  }

  // Junta linhas repetidas (mesma peça + tamanho).
  const merged = new Map<string, { productId: string; size: string; quantity: number }>();
  for (const item of input.items) {
    const key = `${item.productId}:${item.size}`;
    const prev = merged.get(key);
    merged.set(key, {
      ...item,
      quantity: Math.min(MAX_QUANTITY, (prev?.quantity ?? 0) + item.quantity),
    });
  }
  const lines = [...merged.values()];

  const productIds = [...new Set(lines.map((l) => l.productId))];
  const found = await db()
    .select()
    .from(products)
    .where(and(inArray(products.id, productIds), eq(products.isVisible, true)));
  const byId = new Map(found.map((p) => [p.id, p]));

  const covers = await db()
    .select({ productId: productPhotos.productId, storageKey: productPhotos.storageKey })
    .from(productPhotos)
    .where(and(inArray(productPhotos.productId, productIds), eq(productPhotos.position, 0)));
  const coverById = new Map(covers.map((c) => [c.productId, c.storageKey]));

  const itemsToInsert = lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) {
      throw new UserFacingError(
        "Uma peça da sua sacola não está mais disponível. Revise a sacola.",
      );
    }
    if (!product.sizes.includes(line.size)) {
      throw new UserFacingError(
        `O tamanho ${line.size} de "${product.name}" não está mais disponível.`,
      );
    }
    return {
      productId: product.id,
      productName: product.name,
      brand: product.brand,
      store: product.store,
      photoKey: coverById.get(product.id) ?? null,
      size: line.size,
      quantity: line.quantity,
      priceCents: product.priceCents,
    };
  });
  const totalCents = itemsToInsert.reduce((s, i) => s + i.priceCents * i.quantity, 0);

  // Código curto pode colidir (raro): tentamos de novo com outro.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateOrderCode(randomBytes, attempt < 3 ? 4 : 6);
    const publicToken = generatePublicToken(randomBytes);
    try {
      await db().transaction(async (tx) => {
        // Libera reservas vencidas e confere o estoque com as peças travadas (FOR UPDATE):
        // duas clientes não conseguem reservar a mesma última unidade.
        await expireOverdueOrders(new Date(), tx);
        await assertAvailable(tx, itemsToInsert);
        const [order] = await tx
          .insert(orders)
          .values({
            code,
            publicToken,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            totalCents,
            paymentDueAt: computeDueAt(new Date(), settings.paymentWindowMinutes),
          })
          .returning({ id: orders.id });
        await tx
          .insert(orderItems)
          .values(itemsToInsert.map((i) => ({ ...i, orderId: order!.id })));
      });
      return { publicToken, code };
    } catch (error) {
      if (isUniqueViolation(error) && attempt < 4) continue;
      throw error;
    }
  }
  throw new Error("Não foi possível gerar um código de pedido");
}

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// ---------------------------------------------------------------------------
// Expiração de pedidos não pagos
// ---------------------------------------------------------------------------

/**
 * Reabre um pedido que expirou (ex.: a cliente pagou depois do prazo e a V viu o Pix).
 * Volta para "aguardando pagamento" com um prazo novo.
 */
export async function reopenExpiredOrder(orderId: string): Promise<void> {
  const settings = await getStoreSettings();
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { id: orderId });
    if (order.status !== "cancelado" || order.cancelReason !== "expirado") {
      throw new UserFacingError("Só dá para reabrir pedidos que expiraram sem pagamento.");
    }
    // As peças podem ter sido reservadas por outra cliente enquanto o pedido estava expirado.
    await assertAvailable(tx, await itemsOf(tx, order.id));
    await tx
      .update(orders)
      .set({
        status: "aguardando_pagamento",
        cancelReason: null,
        cancelledAt: null,
        paymentDueAt: computeDueAt(new Date(), settings.paymentWindowMinutes),
      })
      .where(eq(orders.id, order.id));
  });
}

export async function getOrderByToken(token: string): Promise<OrderWithItems | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  await expireOverdueOrders();
  const order = await db().query.orders.findFirst({ where: eq(orders.publicToken, token) });
  return order ? withItems(order) : null;
}

/** Cliente toca em "Já paguei". */
export async function reportPayment(token: string): Promise<void> {
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { publicToken: token });
    if (order.status === "pagamento_informado" || isPaid(order.status)) return; // idempotente
    if (
      (order.status === "aguardando_pagamento" && isPastDue(order.paymentDueAt)) ||
      order.cancelReason === "expirado"
    ) {
      throw new UserFacingError(
        "O prazo para pagar este pedido acabou. Se você já fez o Pix, fale com a gente no WhatsApp.",
      );
    }
    await transition(tx, order, "pagamento_informado");
  });
}

// ---------------------------------------------------------------------------
// Painel da V
// ---------------------------------------------------------------------------

export type OrderFilter = "atencao" | "pagos" | "retirada" | "finalizados" | "todos";

const FILTER_STATUSES: Record<OrderFilter, OrderStatus[] | null> = {
  atencao: ["pagamento_informado", "aguardando_pagamento"],
  pagos: ["pago"],
  retirada: ["pronto_retirada"],
  finalizados: ["retirado", "cancelado"],
  todos: null,
};

export async function listOrders(filter: OrderFilter): Promise<OrderWithItems[]> {
  await expireOverdueOrders();
  const statuses = FILTER_STATUSES[filter];
  const rows = await db()
    .select()
    .from(orders)
    .where(statuses ? inArray(orders.status, statuses) : undefined)
    .orderBy(
      // Pix informado primeiro: é o que a V precisa olhar agora.
      sql`CASE WHEN ${orders.status} = 'pagamento_informado' THEN 0 ELSE 1 END`,
      desc(orders.createdAt),
    )
    .limit(200);
  if (rows.length === 0) return [];
  const items = await db()
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(...STABLE_ITEM_ORDER);
  return rows.map((o) => ({ ...o, items: items.filter((i) => i.orderId === o.id) }));
}

export async function getOrder(id: string): Promise<OrderWithItems | null> {
  if (!z.uuid().safeParse(id).success) return null;
  await expireOverdueOrders();
  const order = await db().query.orders.findFirst({ where: eq(orders.id, id) });
  return order ? withItems(order) : null;
}

export async function getDashboard(): Promise<{
  paymentToConfirm: number;
  awaitingPayment: number;
  unitsToBuy: number;
  readyForPickup: number;
  paidTotalCents: number;
}> {
  await expireOverdueOrders();
  const byStatus = await db()
    .select({ status: orders.status, n: count(), total: sum(orders.totalCents) })
    .from(orders)
    .groupBy(orders.status);
  const n = (s: OrderStatus) => byStatus.find((r) => r.status === s)?.n ?? 0;
  const paidTotalCents = byStatus
    .filter((r) => isPaid(r.status))
    .reduce((acc, r) => acc + Number(r.total ?? 0), 0);

  const [toBuy] = await db()
    .select({ units: sum(orderItems.quantity) })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.status, "pago"), eq(orderItems.status, "pendente")));

  return {
    paymentToConfirm: n("pagamento_informado"),
    awaitingPayment: n("aguardando_pagamento"),
    unitsToBuy: Number(toBuy?.units ?? 0),
    readyForPickup: n("pronto_retirada"),
    paidTotalCents,
  };
}

/** O que a V precisa comprar agora (pedidos pagos, peças pendentes). */
export async function getShoppingList(): Promise<{
  toBuy: ShoppingStore[];
  recentlyResolved: (OrderItem & { orderCode: string })[];
}> {
  const pending = await db()
    .select({ item: orderItems, orderCode: orders.code })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.status, "pago"), eq(orderItems.status, "pendente")));

  const resolved = await db()
    .select({ item: orderItems, orderCode: orders.code })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        inArray(orders.status, ["pago", "pronto_retirada"]),
        inArray(orderItems.status, ["comprado", "indisponivel"]),
      ),
    )
    .orderBy(desc(orderItems.updatedAt))
    .limit(30);

  return {
    toBuy: buildShoppingList(
      pending.map(({ item, orderCode }) => ({
        itemId: item.id,
        orderCode,
        productId: item.productId,
        productName: item.productName,
        photoKey: item.photoKey,
        store: item.store,
        size: item.size,
        quantity: item.quantity,
      })),
    ),
    recentlyResolved: resolved.map(({ item, orderCode }) => ({ ...item, orderCode })),
  };
}

export async function confirmPayment(orderId: string): Promise<void> {
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { id: orderId });
    if (isPaid(order.status)) return;
    // Pix confirmado = venda: o estoque baixa de vez (a reserva vira venda).
    await moveStock(tx, await itemsOf(tx, order.id), "out");
    await transition(tx, order, "pago");
  });
}

/** A V não encontrou o Pix: volta para "aguardando". */
export async function rejectPaymentReport(orderId: string): Promise<void> {
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { id: orderId });
    await transition(tx, order, "aguardando_pagamento");
  });
}

export async function cancelOrder(orderId: string): Promise<void> {
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { id: orderId });
    const wasPaid = isPaid(order.status);
    await transition(tx, order, "cancelado", { cancelReason: "manual" });
    if (wasPaid) {
      // Venda desfeita: as unidades voltam ao estoque (menos as que a V não encontrou).
      const items = await itemsOf(tx, order.id);
      await moveStock(
        tx,
        items.filter((i) => i.status !== "indisponivel"),
        "in",
      );
    }
  });
}

export async function markPickedUp(orderId: string, pickedUp: boolean): Promise<void> {
  await db().transaction(async (tx) => {
    const order = await lockOrder(tx, { id: orderId });
    await transition(tx, order, pickedUp ? "retirado" : "pronto_retirada");
  });
}

/**
 * Marca peças como compradas / não encontradas / de volta a pendente
 * (o "desfazer" é importante: a V faz isso com uma mão, dentro da loja).
 * Atualiza o status dos pedidos afetados.
 */
export async function setItemsStatus(itemIds: string[], status: ItemStatus): Promise<void> {
  const ids = z.array(z.uuid()).min(1).max(200).parse(itemIds);
  await db().transaction(async (tx) => {
    const rows = await tx
      .select({ orderId: orderItems.orderId })
      .from(orderItems)
      .where(inArray(orderItems.id, ids));
    const orderIds = [...new Set(rows.map((r) => r.orderId))];

    for (const orderId of orderIds) {
      const order = await lockOrder(tx, { id: orderId });
      if (order.status !== "pago" && order.status !== "pronto_retirada") {
        throw new UserFacingError(`O pedido ${order.code} não está pago ainda.`);
      }
      await tx
        .update(orderItems)
        .set({ status, refundedAt: status === "indisponivel" ? undefined : null })
        .where(and(eq(orderItems.orderId, orderId), inArray(orderItems.id, ids)));

      const items = await tx
        .select({ status: orderItems.status })
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));
      const next = statusAfterItemsChange(order.status, items);
      if (next !== order.status) await transition(tx, order, next);
    }
  });
}

export async function markItemRefunded(itemId: string, refunded: boolean): Promise<void> {
  await db()
    .update(orderItems)
    .set({ refundedAt: refunded ? new Date() : null })
    .where(and(eq(orderItems.id, itemId), eq(orderItems.status, "indisponivel")));
}

// ---------------------------------------------------------------------------
// Internos
// ---------------------------------------------------------------------------

async function withItems(order: Order): Promise<OrderWithItems> {
  const items = await db()
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .orderBy(...STABLE_ITEM_ORDER);
  return { ...order, items };
}

async function itemsOf(tx: Transaction, orderId: string): Promise<OrderItem[]> {
  return tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

/** SELECT ... FOR UPDATE: evita duas mudanças simultâneas no mesmo pedido. */
async function lockOrder(
  tx: Transaction,
  where: { id: string } | { publicToken: string },
): Promise<Order> {
  const condition =
    "id" in where ? eq(orders.id, where.id) : eq(orders.publicToken, where.publicToken);
  const [order] = await tx.select().from(orders).where(condition).for("update");
  if (!order) throw new UserFacingError("Pedido não encontrado");
  return order;
}

const TIMESTAMP_FOR: Partial<Record<OrderStatus, keyof Order>> = {
  pagamento_informado: "paymentReportedAt",
  pago: "paidAt",
  pronto_retirada: "readyAt",
  retirado: "pickedUpAt",
  cancelado: "cancelledAt",
};

async function transition(
  tx: Transaction,
  order: Order,
  to: OrderStatus,
  extra: Partial<Pick<Order, "cancelReason">> = {},
): Promise<void> {
  assertTransition(order.status, to);
  const stamp = TIMESTAMP_FOR[to];
  await tx
    .update(orders)
    .set({ status: to, ...extra, ...(stamp ? { [stamp]: new Date() } : {}) })
    .where(eq(orders.id, order.id));
  order.status = to;
}
