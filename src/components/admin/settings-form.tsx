"use client";

import { useActionState } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import { Button, Card, ErrorNote, Field, Input, Textarea } from "@/components/ui";
import type { StoreSettings } from "@/server/services/settings.service";

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);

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
      {state?.ok && (
        <p className="animate-surge text-oliva text-center text-sm font-semibold">Salvo ✓</p>
      )}

      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "Salvando…" : "Salvar ajustes"}
      </Button>
    </form>
  );
}
