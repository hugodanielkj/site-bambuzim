"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { reportPaymentAction } from "@/app/(loja)/actions";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Button, Card, ErrorNote, cx } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { PixCountdown } from "./pix-countdown";

type Props = {
  token: string;
  totalCents: number;
  /** Fim do prazo (ISO). Depois disso o pedido expira e a reserva é liberada. */
  dueAt: string;
  pix: { copyPaste: string; qrCodeDataUrl: string } | null;
};

/**
 * No celular a cliente quase sempre paga pelo "copia e cola" (o QR fica na mesma tela).
 * Por isso o botão principal é COPIAR; o QR fica disponível para quem paga de outro aparelho.
 */
export function PixPayment({ token, totalCents, pix, dueAt }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const copy = async () => {
    if (!pix) return;
    try {
      await navigator.clipboard.writeText(pix.copyPaste);
    } catch {
      // Fallback para navegadores sem Clipboard API.
      const area = document.createElement("textarea");
      area.value = pix.copyPaste;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 4000);
  };

  const confirm = () =>
    startTransition(async () => {
      const result = await reportPaymentAction(token);
      if (result.ok) router.refresh();
      else setError(result.error);
    });

  if (!pix) {
    return (
      <Card className="text-musgo text-center text-sm">
        O Pix ainda não foi configurado pela loja. Fale com a gente pelo WhatsApp para pagar. 💛
      </Card>
    );
  }

  return (
    <Card className="text-center">
      <p className="rotulo">Valor do Pix</p>
      <p className="font-display text-oliva mt-1 text-4xl">{formatBRL(totalCents)}</p>
      <PixCountdown dueAt={dueAt} />

      <Button
        type="button"
        onClick={copy}
        size="lg"
        block
        variant={copied ? "secondary" : "primary"}
        className="mt-6"
      >
        {copied ? <CheckIcon size={20} /> : <CopyIcon size={20} />}
        {copied ? "Código copiado!" : "Copiar código Pix"}
      </Button>
      <p className="text-musgo mt-3 text-xs leading-relaxed">
        Abra o app do seu banco › <b>Pix</b> › <b>Pix Copia e Cola</b> e cole o código.
      </p>

      <button
        type="button"
        onClick={() => setShowQr(!showQr)}
        className="text-oliva decoration-areia mt-4 text-sm font-semibold underline underline-offset-4"
      >
        {showQr ? "Esconder QR code" : "Prefiro o QR code"}
      </button>
      <div
        className={cx(
          "grid transition-all duration-300",
          showQr ? "mt-4 grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <img
            src={pix.qrCodeDataUrl}
            alt="QR code do Pix"
            className="ring-areia mx-auto size-52 rounded-2xl bg-white p-3 ring-1"
          />
        </div>
      </div>

      <div className="border-areia mt-6 border-t pt-6">
        <p className="text-musgo mb-3 text-sm">Já fez o Pix? Avise a gente:</p>
        <Button type="button" onClick={confirm} disabled={pending} variant="accent" size="lg" block>
          {pending ? "Enviando…" : "Já paguei"}
        </Button>
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      </div>
    </Card>
  );
}
