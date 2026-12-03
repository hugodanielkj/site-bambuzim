import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/icons";
import { ClearCart } from "@/components/store/clear-cart";
import { OrderProgress } from "@/components/store/order-progress";
import { PixPayment } from "@/components/store/pix-payment";
import { Badge, Card, buttonClasses } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { RebuyButton } from "@/components/store/rebuy-button";
import { ITEM_STATUS_LABEL, refundDueCents, type OrderStatus } from "@/domain/order-status";
import { messages, whatsappLink } from "@/domain/whatsapp";
import { publicUrl } from "@/server/env";
import { paymentProvider } from "@/server/payments/payment-provider";
import { getOrderByToken } from "@/server/services/orders.service";
import { getStoreSettings } from "@/server/services/settings.service";
import { photoUrl } from "@/server/storage/images";

export const metadata: Metadata = { title: "Seu pedido", robots: { index: false } };

const HEADLINE: Record<OrderStatus, { title: string; text: string }> = {
  aguardando_pagamento: {
    title: "Falta só o Pix",
    text: "Assim que o pagamento cair, compramos suas peças na loja.",
  },
  pagamento_informado: {
    title: "Recebemos seu aviso",
    text: "Vamos conferir o Pix e confirmar por aqui. Pode fechar esta página tranquila.",
  },
  pago: {
    title: "Pix confirmado 💛",
    text: "Agora é com a gente: vamos buscar suas peças na loja.",
  },
  pronto_retirada: {
    title: "Suas peças chegaram!",
    text: "Estão separadinhas esperando por você.",
  },
  retirado: { title: "Pedido entregue", text: "Obrigada pela confiança. Até a próxima! 🐼" },
  cancelado: {
    title: "Pedido cancelado",
    text: "Se tiver alguma dúvida, é só chamar a gente no WhatsApp.",
  },
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ novo?: string }>;
}) {
  const [{ token }, { novo }] = await Promise.all([params, searchParams]);
  const [order, settings] = await Promise.all([getOrderByToken(token), getStoreSettings()]);
  if (!order) notFound();

  const pix =
    order.status === "aguardando_pagamento" && paymentProvider.isConfigured()
      ? await paymentProvider.createPixCharge({
          orderCode: order.code,
          amountCents: order.totalCents,
        })
      : null;

  const expired = order.status === "cancelado" && order.cancelReason === "expirado";
  const headline = expired
    ? {
        title: "O prazo do Pix acabou",
        text: "Este pedido expirou sem pagamento. As peças continuam na vitrine: é só montar a sacola de novo.",
      }
    : HEADLINE[order.status];
  const refund = refundDueCents(order.status, order.items);
  const url = publicUrl(`/pedido/${order.publicToken}`);
  const whatsappText =
    order.status === "aguardando_pagamento" || order.status === "pagamento_informado"
      ? messages.customerPaid({ ...order, url })
      : `Oi! Sobre o pedido ${order.code}: `;

  return (
    <div className="px-5 pt-4">
      {novo && <ClearCart />}

      <div className="text-center">
        <p className="rotulo">Pedido {order.code}</p>
        <h1 className="mt-2 text-[1.9rem] leading-tight">{headline.title}</h1>
        <p className="text-musgo mx-auto mt-2 max-w-xs">{headline.text}</p>
      </div>

      <div className="my-8">
        <OrderProgress status={order.status} />
      </div>

      {order.status === "aguardando_pagamento" && (
        <PixPayment
          token={order.publicToken}
          totalCents={order.totalCents}
          pix={pix}
          dueAt={order.paymentDueAt.toISOString()}
        />
      )}

      {expired && (
        <RebuyButton
          items={order.items.map((i) => ({
            productId: i.productId,
            size: i.size,
            quantity: i.quantity,
            name: i.productName,
            priceCents: i.priceCents,
            photoUrl: i.photoKey ? photoUrl(i.photoKey, "sm") : null,
          }))}
        />
      )}

      {order.status === "pronto_retirada" && settings.pickupInfo && (
        <Card tone="salvia" className="text-center">
          <p className="rotulo">Retirada</p>
          <p className="text-oliva mt-2 whitespace-pre-line">{settings.pickupInfo}</p>
        </Card>
      )}

      {refund > 0 && (
        <Card tone="pessego" className="mt-4 text-sm">
          Não encontramos uma das peças na loja 😔 Vamos devolver <b>{formatBRL(refund)}</b> no seu
          Pix.
        </Card>
      )}

      <section className="mt-8">
        <h2 className="rotulo mb-3 font-sans">Suas peças</h2>
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <div className="bg-linho h-16 w-13 shrink-0 overflow-hidden rounded-xl">
                {item.photoKey && (
                  <img
                    src={photoUrl(item.photoKey, "sm")}
                    alt=""
                    className="size-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.productName}</p>
                <p className="text-musgo text-xs">
                  {item.size} · {item.quantity}× {formatBRL(item.priceCents)}
                </p>
              </div>
              {order.status !== "aguardando_pagamento" &&
                order.status !== "pagamento_informado" &&
                order.status !== "cancelado" && (
                  <Badge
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
            </li>
          ))}
        </ul>
        <div className="border-areia mt-4 flex items-baseline justify-between border-t pt-4">
          <span className="text-musgo text-sm">Total</span>
          <span className="text-oliva font-semibold">{formatBRL(order.totalCents)}</span>
        </div>
      </section>

      {settings.whatsapp && (
        <a
          href={whatsappLink(settings.whatsapp, whatsappText)}
          className={buttonClasses("secondary", "lg", true) + " mt-8"}
        >
          <WhatsAppIcon size={20} /> Falar com a gente
        </a>
      )}

      <p className="text-musgo mt-6 text-center text-xs">
        Guarde este link para acompanhar seu pedido.
      </p>
    </div>
  );
}
