"use client";

import { useActionState, useEffect, useState } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import { CheckIcon } from "@/components/icons";
import { Button, Card, ErrorNote, Field, Input, Textarea, cx, inputClasses } from "@/components/ui";
import { PAYMENT_WINDOW_OPTIONS, formatWindow } from "@/domain/payment-deadline";
import type { StoreSettings } from "@/server/services/settings.service";

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);

  // A confirmação aparece no próprio botão ("✓ Salvo") por alguns segundos, sem
  // inserir linhas na tela (nada "pula" de lugar). Cada envio gera um novo `state`,
  // então guardamos qual deles já teve a confirmação escondida.
  const [dismissed, setDismissed] = useState<typeof state>(null);
  useEffect(() => {
    if (!state?.ok) return;
    const timer = setTimeout(() => setDismissed(state), 2500);
    return () => clearTimeout(timer);
  }, [state]);
  const justSaved = Boolean(state?.ok) && dismissed !== state && !pending;

  return (
    <form action={action} className="space-y-5">
      <Card className="space-y-5">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="text-oliva block font-semibold">Aceitando pedidos</span>
            <span className="text-musgo block text-sm">Desligue ao fim da rodada da semana</span>
          </span>
          <input
            type="checkbox"
            name="ordersOpen"
            defaultChecked={settings.ordersOpen}
            className="accent-oliva size-6"
          />
        </label>
        <Field label="Prazo dos pedidos" hint="Aparece no topo da vitrine">
          <Input
            name="deadline"
            defaultValue={settings.deadline}
            placeholder="até sexta, 6/12"
            maxLength={80}
          />
        </Field>
        <Field
          label="Prazo para pagar o Pix"
          hint="Depois disso, o pedido sem pagamento expira e as peças reservadas voltam para a vitrine"
        >
          <select
            name="paymentWindowMinutes"
            defaultValue={settings.paymentWindowMinutes}
            className={cx(inputClasses, "appearance-none")}
          >
            {PAYMENT_WINDOW_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {formatWindow(m)}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      <Card className="space-y-5">
        <Field label="Retirada" hint="Onde e a partir de quando as clientes retiram">
          <Textarea
            name="pickupInfo"
            defaultValue={settings.pickupInfo}
            placeholder="Moema, São Paulo — a partir de 15/12. Combinamos o horário pelo WhatsApp."
            maxLength={240}
          />
        </Field>
        <Field label="Seu WhatsApp" hint="Botão “Falar com a gente” do site">
          <Input
            name="whatsapp"
            type="tel"
            inputMode="tel"
            defaultValue={settings.whatsapp}
            placeholder="(11) 98765-4321"
          />
        </Field>
        <Field label="Recado da vitrine">
          <Textarea name="announcement" defaultValue={settings.announcement} maxLength={160} />
        </Field>
      </Card>

      {state && !state.ok && <ErrorNote>{state.error}</ErrorNote>}

      <Button
        type="submit"
        size="lg"
        block
        disabled={pending}
        variant={justSaved ? "secondary" : "primary"}
      >
        {pending ? (
          "Salvando…"
        ) : justSaved ? (
          <>
            <CheckIcon size={20} /> Salvo
          </>
        ) : (
          "Salvar ajustes"
        )}
      </Button>
      {/* Anúncio para leitores de tela, sem ocupar espaço visual. */}
      <p className="sr-only" aria-live="polite">
        {justSaved ? "Ajustes salvos" : ""}
      </p>
    </form>
  );
}
