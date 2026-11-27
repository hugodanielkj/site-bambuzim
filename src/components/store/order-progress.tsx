import { CheckIcon } from "@/components/icons";
import { cx } from "@/components/ui";
import type { OrderStatus } from "@/domain/order-status";

const STEPS = ["Pix", "Compra na loja", "Retirada"] as const;

function currentStep(status: OrderStatus): number {
  switch (status) {
    case "aguardando_pagamento":
    case "pagamento_informado":
      return 0;
    case "pago":
      return 1;
    case "pronto_retirada":
      return 2;
    case "retirado":
      return 3;
    default:
      return -1;
  }
}

/** Linha do tempo de 3 passos: a cliente sabe sempre "onde está" o pedido. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const step = currentStep(status);
  if (step < 0) return null;
  return (
    <ol className="flex items-start">
      {STEPS.map((label, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span
                className={cx(
                  "absolute top-4 right-1/2 h-px w-full -translate-y-1/2",
                  i <= step ? "bg-salvia-400" : "bg-areia",
                )}
              />
            )}
            <span
              className={cx(
                "relative z-10 grid size-8 place-items-center rounded-full text-sm font-bold",
                done && "bg-salvia-400 text-white",
                active && "bg-oliva text-creme ring-salvia-100 ring-4",
                !done && !active && "bg-creme text-musgo ring-areia ring-1",
              )}
            >
              {done ? <CheckIcon size={16} /> : i + 1}
            </span>
            <span className={cx("mt-2 text-xs", active ? "text-oliva font-bold" : "text-musgo")}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
