import type { Metadata } from "next";
import Link from "next/link";
import { SettingsForm } from "@/components/admin/settings-form";
import { ChevronLeftIcon } from "@/components/icons";
import { Badge, Button, Card } from "@/components/ui";
import { formatBrPhone } from "@/domain/phone";
import { PIX_KEY_KIND_LABEL, maskPixKey } from "@/domain/pix-key";
import { env } from "@/server/env";
import { paymentProvider } from "@/server/payments/payment-provider";
import { getStoreSettings } from "@/server/services/settings.service";
import { logoutAction } from "../../actions";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const settings = await getStoreSettings();
  const { PIX_KEY, PIX_MERCHANT_NAME, PIX_MERCHANT_CITY } = env();
  const pixKey = paymentProvider.pixKey();
  const pixStatus = pixKey ? "ok" : PIX_KEY.trim() ? "invalida" : "vazia";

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
          <Badge tone={pixKey ? "salvia" : "pessego"}>
            {pixStatus === "ok"
              ? "Configurado"
              : pixStatus === "invalida"
                ? "Chave inválida"
                : "Falta configurar"}
          </Badge>
        </div>
        {pixKey ? (
          <p className="text-musgo text-sm">
            {PIX_KEY_KIND_LABEL[pixKey.kind]} {maskPixKey(pixKey)}
            <br />
            {PIX_MERCHANT_NAME} · {PIX_MERCHANT_CITY}
          </p>
        ) : (
          <p className="text-pessego-700 text-sm">
            {pixStatus === "invalida"
              ? "A chave em PIX_KEY (arquivo .env) não está num formato aceito. Use CPF ou CNPJ só com números, celular com +55 (ex.: +5531999999999), e-mail ou chave aleatória."
              : "Preencha PIX_KEY no arquivo .env."}
          </p>
        )}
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
