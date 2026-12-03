import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { ChevronLeftIcon, WhatsAppIcon } from "@/components/icons";
import { Badge, Card, buttonClasses } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { ITEM_STATUS_LABEL, isPaid, refundDueCents } from "@/domain/order-status";
import { formatBrPhone } from "@/domain/phone";
import { messages, whatsappLink } from "@/domain/whatsapp";
import { formatDateTime } from "@/lib/dates";
import { formatDeadline } from "@/domain/payment-deadline";
import { publicUrl } from "@/server/env";
import { getOrder } from "@/server/services/orders.service";
import { getStoreSettings } from "@/server/services/settings.service";
import { photoUrl } from "@/server/storage/images";
import {
  cancelOrderAction,
  confirmPaymentAction,
  markPickedUpAction,
  markRefundedAction,
  rejectPaymentAction,
  reopenExpiredOrderAction,
  setItemsStatusAction,
} from "../../../actions";

export const metadata: Metadata = { title: "Pedido" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, settings] = await Promise.all([getOrder(id), getStoreSettings()]);
  if (!order) notFound();

  const url = publicUrl(`/pedido/${order.publicToken}`);
  const msgOrder = { ...order, url };
  const refund = refundDueCents(order.status, order.items);
  const paid = isPaid(order.status);
  const canCancel = !["retirado", "cancelado"].includes(order.status);

  // Mensagem de WhatsApp sugerida conforme o momento do pedido.
  const suggested =
    order.status === "aguardando_pagamento"
      ? { label: "Lembrar do Pix", text: messages.paymentReminder(msgOrder) }
      : order.status === "pronto_retirada"
        ? {
            label: "Avisar que chegou",
            text: messages.readyForPickup(msgOrder, settings.pickupInfo, refund),
          }
        : refund > 0
          ? { label: "Avisar reembolso", text: messages.itemUnavailable(msgOrder, refund) }
          : order.status === "pago"
            ? { label: "Confirmar recebimento", text: messages.paymentConfirmed(msgOrder) }
            : { label: "Conversar", text: `Oi, ${order.customerName.split(" ")[0]}! ` };

  return (
    <div className="space-y-5">
      <Link
        href="/admin/pedidos"
        className="text-musgo -ml-2 inline-flex h-10 items-center gap-1 pr-3 text-sm"
      >
        <ChevronLeftIcon size={20} /> Pedidos
      </Link>

      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="rotulo">
            {order.code} · {formatDateTime(order.createdAt)}
          </p>
          <h1 className="mt-1 text-[1.75rem] leading-tight">{order.customerName}</h1>
          <p className="text-musgo text-sm">{formatBrPhone(order.customerPhone)}</p>
        </div>
        <OrderStatusBadge status={order.status} cancelReason={order.cancelReason} />
      </header>

      <a
        href={whatsappLink(order.customerPhone, suggested.text)}
        target="_blank"
        rel="noreferrer"
        className={buttonClasses("secondary", "md", true)}
      >
        <WhatsAppIcon size={18} /> {suggested.label}
      </a>

      {/* Pedido que expirou sem pagamento: a V pode reabrir se o Pix caiu depois */}
      {order.status === "cancelado" && order.cancelReason === "expirado" && (
        <Card tone="pessego" className="space-y-3 text-sm">
          <p>
            Expirou sem pagamento
            {order.cancelledAt ? ` em ${formatDateTime(order.cancelledAt)}` : ""}. Se o Pix caiu
            depois do prazo, reabra o pedido e confirme o pagamento.
          </p>
          <ActionButton
            action={reopenExpiredOrderAction.bind(null, order.id)}
            variant="secondary"
            block
          >
            Reabrir pedido
          </ActionButton>
        </Card>
      )}

      {/* Ação principal do momento */}
      {(order.status === "aguardando_pagamento" || order.status === "pagamento_informado") && (
        <Card tone="salvia" className="space-y-3">
          <p className="text-oliva text-sm">
            {order.status === "pagamento_informado"
              ? "A cliente avisou que pagou. Confira no extrato do banco:"
              : "Ainda sem aviso de pagamento. Se o Pix caiu, confirme:"}
            <br />
            <b className="text-lg">{formatBRL(order.totalCents)}</b>{" "}
            <span className="text-musgo">· identificador {order.code}</span>
            {order.status === "aguardando_pagamento" && (
              <>
                <br />
                <span className="text-musgo">Expira {formatDeadline(order.paymentDueAt)}</span>
              </>
            )}
          </p>
          <ActionButton
            action={confirmPaymentAction.bind(null, order.id)}
            size="lg"
            block
            pendingLabel="Confirmando…"
          >
            Pix recebido ✓
          </ActionButton>
          {order.status === "pagamento_informado" && (
            <ActionButton
              action={rejectPaymentAction.bind(null, order.id)}
              variant="ghost"
              block
              confirm="Voltar o pedido para 'aguardando Pix'? A cliente verá o Pix de novo."
            >
              Não encontrei o Pix
            </ActionButton>
          )}
        </Card>
      )}

      {order.status === "pronto_retirada" && (
        <ActionButton action={markPickedUpAction.bind(null, order.id, true)} size="lg" block>
          Cliente retirou ✓
        </ActionButton>
      )}

      {refund > 0 && (
        <Card tone="pessego" className="text-sm">
          Devolver <b>{formatBRL(refund)}</b> para a cliente (peças não encontradas). Marque cada
          peça como reembolsada abaixo depois de fazer o Pix.
        </Card>
      )}

      <section>
        <h2 className="rotulo mb-3 font-sans">Peças</h2>
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="ring-areia/70 rounded-3xl bg-white/70 p-3 ring-1">
              <div className="flex gap-3">
                <div className="bg-linho h-20 w-16 shrink-0 overflow-hidden rounded-2xl">
                  {item.photoKey && (
                    <img src={photoUrl(item.photoKey)} alt="" className="size-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-semibold">{item.productName}</p>
                  <p className="text-musgo text-sm">
                    {item.size} · {item.quantity}× {formatBRL(item.priceCents)}
                  </p>
                  {item.store && <p className="text-musgo text-xs">📍 {item.store}</p>}
                </div>
                {paid && (
                  <Badge
                    className="self-start"
                    tone={
                      item.status === "comprado"
                        ? "salvia"
                        : item.status === "indisponivel"
                          ? "pessego"
                          : "neutral"
                    }
                  >
                    {ITEM_STATUS_LABEL[item.status]}
                  </Badge>
                )}
              </div>

              {paid && order.status !== "retirado" && (
                <div className="mt-3 flex gap-2">
                  {item.status === "pendente" ? (
                    <>
                      <ActionButton
                        action={setItemsStatusAction.bind(null, [item.id], "comprado")}
                        className="flex-1"
                        block
                      >
                        Comprei
                      </ActionButton>
                      <ActionButton
                        action={setItemsStatusAction.bind(null, [item.id], "indisponivel")}
                        variant="secondary"
                        className="flex-1"
                        block
                      >
                        Não achei
                      </ActionButton>
                    </>
                  ) : (
                    <ActionButton
                      action={setItemsStatusAction.bind(null, [item.id], "pendente")}
                      variant="ghost"
                      size="md"
                    >
                      Desfazer
                    </ActionButton>
                  )}
                  {item.status === "indisponivel" && (
                    <ActionButton
                      action={markRefundedAction.bind(null, item.id, !item.refundedAt)}
                      variant={item.refundedAt ? "ghost" : "accent"}
                      className="ml-auto"
                    >
                      {item.refundedAt ? "Reembolsado ✓" : "Marcar reembolsado"}
                    </ActionButton>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-baseline justify-between px-1">
          <span className="text-musgo text-sm">Total</span>
          <span className="font-display text-oliva text-2xl">{formatBRL(order.totalCents)}</span>
        </div>
      </section>

      <div className="flex flex-col items-center gap-2 pt-4">
        {order.status === "retirado" && (
          <ActionButton action={markPickedUpAction.bind(null, order.id, false)} variant="ghost">
            Desfazer retirada
          </ActionButton>
        )}
        {canCancel && (
          <ActionButton
            action={cancelOrderAction.bind(null, order.id)}
            variant="danger"
            confirm={
              paid
                ? "Cancelar este pedido JÁ PAGO? Lembre de devolver o Pix para a cliente."
                : "Cancelar este pedido?"
            }
          >
            Cancelar pedido
          </ActionButton>
        )}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-musgo text-xs underline underline-offset-4"
        >
          Ver como a cliente vê
        </a>
      </div>
    </div>
  );
}
