import { Badge } from "@/components/ui";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-status";

const TONE: Record<OrderStatus, "neutral" | "salvia" | "pessego" | "oliva"> = {
  aguardando_pagamento: "neutral",
  pagamento_informado: "pessego",
  pago: "salvia",
  pronto_retirada: "oliva",
  retirado: "neutral",
  cancelado: "neutral",
};

export function OrderStatusBadge({
  status,
  cancelReason,
}: {
  status: OrderStatus;
  cancelReason?: "expirado" | "manual" | null;
}) {
  if (status === "cancelado" && cancelReason === "expirado") {
    return <Badge tone="neutral">Expirado</Badge>;
  }
  return <Badge tone={TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}
