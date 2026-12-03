import { and, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";
import {
  availability,
  checkAvailable,
  decrementStock,
  incrementStock,
  type Availability,
} from "@/domain/stock";
import { db, type Database, type Transaction } from "../db/client";
import { orderItems, orders, products } from "../db/schema";
import { UserFacingError } from "../errors";

/**
 * Estoque e reservas (ver domain/stock.ts e docs/adr/0010).
 * Módulo compartilhado por products.service (vitrine) e orders.service (checkout,
 * confirmação), para não haver import circular entre os dois.
 */

type Executor = Database | Transaction;

/** Pedidos que seguram unidades enquanto aguardam a V confirmar o Pix. */
export const RESERVING_STATUSES = ["aguardando_pagamento", "pagamento_informado"] as const;

/**
 * Cancela (motivo "expirado") os pedidos "aguardando pagamento" que passaram do prazo,
 * liberando as reservas. Expiração preguiçosa (ADR 0009): roda antes de qualquer leitura
 * de pedidos ou de disponibilidade. Um único UPDATE atômico.
 */
export async function expireOverdueOrders(
  now = new Date(),
  exec: Executor = db(),
): Promise<number> {
  const expired = await exec
    .update(orders)
    .set({ status: "cancelado", cancelReason: "expirado", cancelledAt: now })
    .where(and(eq(orders.status, "aguardando_pagamento"), lte(orders.paymentDueAt, now)))
    .returning({ id: orders.id });
  return expired.length;
}

/** Unidades reservadas por peça e tamanho: Map<productId, { "6M": 2 }>. */
export async function reservedUnits(
  exec: Executor,
  productIds?: string[],
): Promise<Map<string, Record<string, number>>> {
  if (productIds && productIds.length === 0) return new Map();
  const rows = await exec
    .select({
      productId: orderItems.productId,
      size: orderItems.size,
      units: sql<number>`sum(${orderItems.quantity})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        inArray(orders.status, [...RESERVING_STATUSES]),
        productIds ? inArray(orderItems.productId, productIds) : isNotNull(orderItems.productId),
      ),
    )
    .groupBy(orderItems.productId, orderItems.size);

  const map = new Map<string, Record<string, number>>();
  for (const row of rows) {
    if (!row.productId) continue;
    const bySize = map.get(row.productId) ?? {};
    bySize[row.size] = Number(row.units);
    map.set(row.productId, bySize);
  }
  return map;
}

/** Disponibilidade de cada peça (estoque − reservas). */
export async function availabilityFor(
  exec: Executor,
  items: { id: string; sizes: string[]; stock: Record<string, number> }[],
): Promise<Map<string, Availability>> {
  const reserved = await reservedUnits(
    exec,
    items.map((i) => i.id),
  );
  return new Map(
    items.map((i) => [i.id, availability(i.sizes, i.stock, reserved.get(i.id) ?? {})]),
  );
}

type Line = { productId: string | null; productName: string; size: string; quantity: number };

/**
 * Garante que as linhas cabem no disponível. Use dentro de uma transação que já
 * travou as peças (FOR UPDATE), para duas clientes não pegarem a mesma última unidade.
 */
export async function assertAvailable(
  tx: Transaction,
  lines: Line[],
  options: { ignoreOrderId?: string } = {},
): Promise<void> {
  const ids = [...new Set(lines.flatMap((l) => (l.productId ? [l.productId] : [])))];
  if (ids.length === 0) return;
  const locked = await tx
    .select({ id: products.id, sizes: products.sizes, stock: products.stock })
    .from(products)
    .where(inArray(products.id, ids))
    .for("update");

  const reserved = await reservedUnits(tx, ids);
  if (options.ignoreOrderId) {
    // Ao confirmar/reabrir um pedido, a reserva dele mesmo não conta contra ele.
    const own = await tx
      .select({
        productId: orderItems.productId,
        size: orderItems.size,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, options.ignoreOrderId));
    for (const o of own) {
      const bySize = o.productId ? reserved.get(o.productId) : undefined;
      if (bySize?.[o.size]) bySize[o.size] = Math.max(0, bySize[o.size]! - o.quantity);
    }
  }

  for (const line of lines) {
    if (!line.productId) continue;
    const product = locked.find((p) => p.id === line.productId);
    if (!product) continue;
    const avail = availability(product.sizes, product.stock, reserved.get(product.id) ?? {});
    const shortage = checkAvailable(avail, line.size, line.quantity);
    if (shortage) {
      throw new UserFacingError(
        shortage.left === 0
          ? `"${line.productName}" no tamanho ${line.size} esgotou 😔 Tire da sacola para continuar.`
          : `Só ${shortage.left === 1 ? "resta 1 unidade" : `restam ${shortage.left} unidades`} de "${line.productName}" no tamanho ${line.size}.`,
      );
    }
  }
}

/** Baixa definitiva do estoque ao confirmar o Pix (ou devolve, com `direction: "in"`). */
export async function moveStock(
  tx: Transaction,
  lines: Line[],
  direction: "out" | "in",
): Promise<void> {
  const ids = [...new Set(lines.flatMap((l) => (l.productId ? [l.productId] : [])))];
  if (ids.length === 0) return;
  const locked = await tx
    .select({ id: products.id, stock: products.stock })
    .from(products)
    .where(inArray(products.id, ids))
    .for("update");

  for (const product of locked) {
    let stock = product.stock;
    for (const line of lines.filter((l) => l.productId === product.id)) {
      try {
        stock =
          direction === "out"
            ? decrementStock(stock, line.size, line.quantity)
            : incrementStock(stock, line.size, line.quantity);
      } catch {
        throw new UserFacingError(
          `Não há estoque de "${line.productName}" ${line.size} para este pedido. Ajuste a quantidade da peça ou cancele o pedido.`,
        );
      }
    }
    await tx.update(products).set({ stock }).where(eq(products.id, product.id));
  }
}
