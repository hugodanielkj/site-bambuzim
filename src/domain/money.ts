/**
 * Dinheiro é sempre guardado em centavos (inteiro) para evitar erros de ponto flutuante.
 */

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number): string {
  // Intl usa espaço não separável entre "R$" e o número; trocamos por espaço normal
  // para o texto colar bem em mensagens de WhatsApp.
  return brl.format(cents / 100).replace(/ /g, " ");
}

/**
 * Converte o que a V digita ("89,90", "89.90", "R$ 1.299,00", "89") em centavos.
 * Retorna null quando não é um valor válido e positivo.
 */
export function parseBRL(input: string): number | null {
  const cleaned = input.replace(/[R$\s]/g, "");
  if (!cleaned) return null;

  let normalized: string;
  if (cleaned.includes(",")) {
    // Formato brasileiro: ponto = milhar, vírgula = decimal.
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else {
    // Só pontos: "1.299" (milhar) vs "89.90" (decimal com 2 casas).
    const parts = cleaned.split(".");
    const last = parts.at(-1) ?? "";
    normalized = parts.length > 1 && last.length === 3 ? parts.join("") : cleaned;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents > 0 ? cents : null;
}

/** Formata centavos para o campo de edição: 8990 → "89,90". */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
