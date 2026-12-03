import QRCode from "qrcode";
import { buildPixPayload } from "@/domain/pix";
import { normalizePixKey, type PixKey } from "@/domain/pix-key";
import { env } from "../env";

export type PixCharge = {
  /** Texto do "Pix copia e cola". */
  copyPaste: string;
  /** QR code como data URL (image/svg+xml). */
  qrCodeDataUrl: string;
};

export type ChargeRequest = { orderCode: string; amountCents: number };

/**
 * Porta de pagamento. A implementação atual é Pix manual (QR estático com a chave
 * do CNPJ; a V confirma o recebimento no painel).
 *
 * Para Pix automático (Mercado Pago, Asaas, Efí...), basta criar outra implementação
 * que gera a cobrança na API do provedor e um webhook que chama
 * `confirmPayment(orderId)` em orders.service. Ver docs/adr/0003-pix-manual.md.
 */
export interface PaymentProvider {
  readonly confirmsAutomatically: boolean;
  isConfigured(): boolean;
  /** Chave reconhecida (tipo + valor normalizado), para exibir no painel. */
  pixKey(): PixKey | null;
  createPixCharge(request: ChargeRequest): Promise<PixCharge>;
}

export class ManualPixProvider implements PaymentProvider {
  readonly confirmsAutomatically = false;

  pixKey(): PixKey | null {
    return normalizePixKey(env().PIX_KEY);
  }

  /** Só considera configurado se a chave estiver num formato que os bancos aceitam. */
  isConfigured(): boolean {
    return this.pixKey() !== null;
  }

  async createPixCharge({ orderCode, amountCents }: ChargeRequest): Promise<PixCharge> {
    const { PIX_MERCHANT_NAME, PIX_MERCHANT_CITY } = env();
    const pixKey = this.pixKey();
    if (!pixKey) throw new Error("Chave Pix ausente ou em formato inválido (PIX_KEY no .env)");
    const copyPaste = buildPixPayload({
      key: pixKey.key,
      merchantName: PIX_MERCHANT_NAME,
      merchantCity: PIX_MERCHANT_CITY,
      amountCents,
      txid: orderCode,
    });
    const svg = await QRCode.toString(copyPaste, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#2E3322", light: "#00000000" },
    });
    return {
      copyPaste,
      qrCodeDataUrl: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
    };
  }
}

export const paymentProvider: PaymentProvider = new ManualPixProvider();
