/**
 * Ciclo de vida de um pedido (sob demanda: a V só compra depois do Pix).
 *
 *   aguardando_pagamento ──(cliente: "já paguei")──► pagamento_informado
 *            │                                              │
 *            └──────────────(V confirma o Pix)──────────────┴──► pago
 *                                                               │
 *        (todas as peças resolvidas: compradas ou indisponíveis)│
 *                                                               ▼
 *                                                       pronto_retirada ──► retirado
 *
 *   Qualquer estado antes de "retirado" pode ir para "cancelado".
 */

export const ORDER_STATUSES = [
  "aguardando_pagamento",
  "pagamento_informado",
  "pago",
  "pronto_retirada",
  "retirado",
  "cancelado",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ITEM_STATUSES = ["pendente", "comprado", "indisponivel"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  aguardando_pagamento: ["pagamento_informado", "pago", "cancelado"],
  pagamento_informado: ["pago", "aguardando_pagamento", "cancelado"],
  pago: ["pronto_retirada", "cancelado"],
  pronto_retirada: ["retirado", "pago", "cancelado"],
  retirado: ["pronto_retirada"],
  cancelado: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export class InvalidTransitionError extends Error {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(`Não é possível mudar o pedido de "${from}" para "${to}"`);
    this.name = "InvalidTransitionError";
  }
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
}

/** Antes do Pix confirmado, a V ainda não compra nada. */
export function isPaid(status: OrderStatus): boolean {
  return status === "pago" || status === "pronto_retirada" || status === "retirado";
}

/**
 * Depois que a V marca cada peça como comprada/indisponível, decide o novo status.
 * - ainda há peça pendente → continua "pago"
 * - pelo menos uma comprada → "pronto_retirada"
 * - nenhuma comprada (tudo indisponível) → "pago" (a V cancela e reembolsa manualmente)
 */
export function statusAfterItemsChange(
  current: OrderStatus,
  items: readonly { status: ItemStatus }[],
): OrderStatus {
  if (current !== "pago" && current !== "pronto_retirada") return current;
  const anyPending = items.some((i) => i.status === "pendente");
  const anyBought = items.some((i) => i.status === "comprado");
  if (!anyPending && anyBought) return "pronto_retirada";
  return "pago";
}

/** Total a devolver para a cliente: peças pagas que a V não encontrou. */
export function refundDueCents(
  orderStatus: OrderStatus,
  items: readonly {
    status: ItemStatus;
    priceCents: number;
    quantity: number;
    refundedAt: Date | null;
  }[],
): number {
  if (!isPaid(orderStatus) && orderStatus !== "cancelado") return 0;
  return items
    .filter((i) => i.status === "indisponivel" && !i.refundedAt)
    .reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  aguardando_pagamento: "Aguardando Pix",
  pagamento_informado: "Pix informado",
  pago: "Pago",
  pronto_retirada: "Pronto para retirar",
  retirado: "Retirado",
  cancelado: "Cancelado",
};

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  pendente: "A comprar",
  comprado: "Comprada",
  indisponivel: "Não encontrada",
};
