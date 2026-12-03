"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui";
import { formatCountdown } from "@/domain/payment-deadline";

/**
 * Contagem regressiva do prazo do Pix ("Reservado por 4:32").
 * Com prazo curto (padrão 5 min), um horário fixo ("até 21:05") obrigaria a cliente a
 * fazer conta; a contagem deixa claro quanto tempo ela tem. Ao zerar, recarrega a
 * página, que passa a mostrar o pedido como expirado.
 */
export function PixCountdown({ dueAt }: { dueAt: string }) {
  const router = useRouter();
  const due = new Date(dueAt).getTime();
  // null no primeiro render: o relógio do servidor e o do celular podem diferir, e assim
  // o HTML do servidor e o do navegador batem (sem erro de hidratação).
  const [now, setNow] = useState<number | null>(null);
  const refreshed = useRef(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (now !== null && now >= due && !refreshed.current) {
      refreshed.current = true;
      router.refresh();
    }
  }, [now, due, router]);

  const left = now === null ? null : due - now;
  const urgent = left !== null && left < 60_000;

  return (
    <p
      className={cx(
        "mt-1 text-xs tabular-nums",
        urgent ? "text-pessego-700 font-semibold" : "text-musgo",
      )}
      aria-live={urgent ? "polite" : "off"}
    >
      {left === null
        ? " "
        : left > 0
          ? `Suas peças ficam reservadas por ${formatCountdown(left)}`
          : "Prazo encerrado"}
    </p>
  );
}
