import type { Metadata } from "next";
import Link from "next/link";
import { SettingsForm } from "@/components/admin/settings-form";
import { ChevronLeftIcon } from "@/components/icons";
import { Badge, Button, Card } from "@/components/ui";
import { formatBrPhone } from "@/domain/phone";
import { env } from "@/server/env";
import { paymentProvider } from "@/server/payments/payment-provider";
import { getStoreSettings } from "@/server/services/settings.service";
import { logoutAction } from "../../actions";

export const metadata: Metadata = { title: "Ajustes" };

function maskPixKey(key: string): string {
  if (key.length <= 6) return "•••";
  return `${key.slice(0, 3)}•••${key.slice(-3)}`;
}

export default async function SettingsPage() {
  const settings = await getStoreSettings();
  const { PIX_KEY, PIX_MERCHANT_NAME } = env();

  return (
    <div className="space-y-6">
      <Link
        href="/admin"
        className="text-musgo -ml-2 inline-flex h-10 items-center gap-1 pr-3 text-sm"
      >
        <ChevronLeftIcon size={20} /> Início
      </Link>
      <h1 className="text-[2rem]">Ajustes</h1>

      <SettingsForm
        settings={{
          ...settings,
          whatsapp: settings.whatsapp ? formatBrPhone(settings.whatsapp) : "",
        }}
      />

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-oliva font-semibold">Pix</p>
          <Badge tone={paymentProvider.isConfigured() ? "salvia" : "pessego"}>
            {paymentProvider.isConfigured() ? "Configurado" : "Falta configurar"}
          </Badge>
        </div>
        <p className="text-musgo text-sm">
          {paymentProvider.isConfigured()
            ? `Chave ${maskPixKey(PIX_KEY)} · ${PIX_MERCHANT_NAME}`
            : "Preencha PIX_KEY no arquivo .env e reinicie o site."}
        </p>
        <p className="text-musgo text-xs">
          Confirmação manual: você confere o extrato e toca em “Pix recebido”.
        </p>
      </Card>

      <form action={logoutAction} className="text-center">
        <Button type="submit" variant="ghost">
          Sair do painel
        </Button>
      </form>
    </div>
  );
}
