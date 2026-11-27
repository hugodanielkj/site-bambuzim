/**
 * Telefones de WhatsApp das clientes (Brasil).
 * Guardamos no formato internacional só com dígitos: 55 + DDD + número.
 */

export function normalizeBrPhone(input: string): string | null {
  const trimmed = input.trim();
  // Número internacional explícito que não é do Brasil.
  if (/^(\+|00)/.test(trimmed) && !/^(\+|00)\s*55/.test(trimmed)) return null;

  let digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1); // 0 de operadora/DDD
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;

  // 55 + DDD (11–99, sem zero) + celular (9 + 8 dígitos) ou fixo (2–5 + 7 dígitos)
  if (!/^55[1-9][1-9](9\d{8}|[2-5]\d{7})$/.test(digits)) return null;
  return digits;
}

/** "5511987654321" → "(11) 98765-4321" */
export function formatBrPhone(normalized: string): string {
  const local = normalized.startsWith("55") ? normalized.slice(2) : normalized;
  const ddd = local.slice(0, 2);
  const rest = local.slice(2);
  const split = rest.length === 9 ? 5 : 4;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}
