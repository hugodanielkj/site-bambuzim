import QRCode from "qrcode";
import { buildPixPayload } from "@/domain/pix";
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
  createPixCharge(request: ChargeRequest): Promise<PixCharge>;
}

export class ManualPixProvider implements PaymentProvider {
  readonly confirmsAutomatically = false;

  isConfigured(): boolean {
    return env().PIX_KEY.trim().length > 0;
  }

  async createPixCharge({ orderCode, amountCents }: ChargeRequest): Promise<PixCharge> {
    const { PIX_KEY, PIX_MERCHANT_NAME, PIX_MERCHANT_CITY } = env();
    const copyPaste = buildPixPayload({
      key: PIX_KEY,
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
