import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { chipClasses } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { formatRemaining } from "@/domain/payment-deadline";
import { timeAgo } from "@/lib/dates";
import { listOrders, type OrderFilter } from "@/server/services/orders.service";
import { photoUrl } from "@/server/storage/images";

export const metadata: Metadata = { title: "Pedidos" };

const FILTERS: { value: OrderFilter; label: string }[] = [
  { value: "atencao", label: "A pagar" },
  { value: "pagos", label: "Pagos" },
  { value: "retirada", label: "Retirada" },
  { value: "finalizados", label: "Finalizados" },
  { value: "todos", label: "Todos" },
];

const EMPTY: Record<OrderFilter, string> = {
  atencao: "Nenhum Pix pendente. Tudo em dia! 💛",
  pagos: "Nenhum pedido pago esperando compra.",
  retirada: "Ninguém esperando para retirar.",
  finalizados: "Nenhum pedido finalizado ainda.",
  todos: "Nenhum pedido ainda. Divulgue a vitrine no grupo!",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { filtro } = await searchParams;
  const filter = FILTERS.find((f) => f.value === filtro)?.value ?? "atencao";
  const orders = await listOrders(filter);

  return (
    <div>
      <h1 className="text-[2rem]">Pedidos</h1>

      <nav className="-mx-5 mt-4 flex scrollbar-none gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/admin/pedidos?filtro=${f.value}`}
            className={chipClasses(f.value === filter)}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="text-musgo py-16 text-center">{EMPTY[filter]}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {orders.map((o) => {
            const units = o.items.reduce((s, i) => s + i.quantity, 0);
            return (
              <li key={o.id}>
                <Link
                  href={`/admin/pedidos/${o.id}`}
                  className="animate-surge rounded-nuvem ring-areia/70 block bg-white/70 p-4 ring-1 transition-colors hover:bg-white"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{o.customerName}</p>
                      <p className="text-musgo text-xs">
                        {o.code} · {timeAgo(o.createdAt)}
                        {o.status === "aguardando_pagamento" &&
                          ` · expira em ${formatRemaining(o.paymentDueAt)}`}
                      </p>
                    </div>
                    <OrderStatusBadge status={o.status} cancelReason={o.cancelReason} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div className="flex -space-x-2">
                      {o.items.slice(0, 4).map((i) => (
                        <span
                          key={i.id}
                          className="bg-linho size-9 overflow-hidden rounded-full ring-2 ring-white"
                        >
                          {i.photoKey && (
                            <img
                              src={photoUrl(i.photoKey)}
                              alt=""
                              className="size-full object-cover"
                            />
                          )}
                        </span>
                      ))}
                    </div>
                    <p className="text-musgo text-sm">
                      {units} {units === 1 ? "peça" : "peças"} ·{" "}
                      <b className="text-oliva">{formatBRL(o.totalCents)}</b>
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
