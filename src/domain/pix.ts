/**
 * Geração do "Pix copia e cola" (BR Code estático) conforme o
 * Manual de Padrões para Iniciação do Pix (Banco Central), formato EMV-MPM.
 *
 * O payload contém chave, valor e um identificador (txid) do pedido, então a
 * cliente não precisa digitar nada e a V reconhece o pedido no extrato.
 */

export type PixPayloadInput = {
  key: string;
  merchantName: string;
  merchantCity: string;
  amountCents: number;
  /** Identificador do pedido: até 25 caracteres alfanuméricos. */
  txid: string;
};

function field(id: string, value: string): string {
  const length = value.length.toString().padStart(2, "0");
  if (value.length > 99) throw new Error(`Campo Pix ${id} excede 99 caracteres`);
  return `${id}${length}${value}`;
}

/** Remove acentos e caracteres fora do conjunto permitido pelo BR Code. */
export function sanitizePixText(text: string, maxLength: number): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .\-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, maxLength)
    .trim();
}

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no campo 63. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPixPayload(input: PixPayloadInput): string {
  if (!input.key.trim()) throw new Error("Chave Pix não configurada");
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("Valor do Pix inválido");
  }
  const txid = input.txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";

  const merchantAccount = field("00", "br.gov.bcb.pix") + field("01", input.key.trim());
  const payload =
    field("00", "01") + // versão do payload
    field("26", merchantAccount) +
    field("52", "0000") + // categoria do comerciante
    field("53", "986") + // moeda: BRL
    field("54", (input.amountCents / 100).toFixed(2)) +
    field("58", "BR") +
    field("59", sanitizePixText(input.merchantName, 25)) +
    field("60", sanitizePixText(input.merchantCity, 15)) +
    field("62", field("05", txid)) +
    "6304";

  return payload + crc16(payload);
}
