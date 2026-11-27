import { formatBRL } from "./money";

/** Link wa.me que abre a conversa com a mensagem já escrita. */
export function whatsappLink(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

type OrderForMessage = {
  code: string;
  customerName: string;
  totalCents: number;
  url: string;
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const messages = {
  /** Cliente → V, logo após pagar. */
  customerPaid(order: OrderForMessage): string {
    return `Oi! Fiz o Pix do pedido ${order.code} (${formatBRL(order.totalCents)}). 💛\n${order.url}`;
  },
  /** V → cliente: lembrete de pagamento. */
  paymentReminder(order: OrderForMessage): string {
    return `Oi, ${firstName(order.customerName)}! Seu pedido ${order.code} está separadinho esperando o Pix de ${formatBRL(order.totalCents)}. É só abrir o link: ${order.url}`;
  },
  /** V → cliente: Pix confirmado. */
  paymentConfirmed(order: OrderForMessage): string {
    return `Oi, ${firstName(order.customerName)}! Recebi seu Pix do pedido ${order.code} 💛 Agora é comigo: vou buscar suas peças na loja. Acompanhe por aqui: ${order.url}`;
  },
  /** V → cliente: pronto para retirar. */
  readyForPickup(order: OrderForMessage, pickupInfo: string, refundCents = 0): string {
    const where = pickupInfo.trim() ? `\n\nRetirada: ${pickupInfo.trim()}` : "";
    const refund =
      refundCents > 0
        ? `\n\nUma das peças eu não encontrei na loja 😔 Vou te devolver ${formatBRL(refundCents)} no Pix.`
        : "";
    return `Oi, ${firstName(order.customerName)}! Suas peças do pedido ${order.code} já estão comigo 🐼💛${refund}${where}\n\n${order.url}`;
  },
  /** V → cliente: alguma peça não foi encontrada. */
  itemUnavailable(order: OrderForMessage, refundCents: number): string {
    return `Oi, ${firstName(order.customerName)}! Infelizmente não encontrei uma das peças do pedido ${order.code} na loja 😔 Vou te devolver ${formatBRL(refundCents)} no Pix. Detalhes: ${order.url}`;
  },
};
