/**
 * Estoque por tamanho (opcional). Ver docs/adr/0010.
 *
 * - `stock` guarda, por tamanho, quantas unidades ainda NÃO foram vendidas
 *   (vendida = Pix confirmado pela V). Tamanho ausente do mapa = sob demanda (sem limite).
 * - Pedidos aguardando Pix (ou com "Já paguei") RESERVAM unidades: elas não podem ser
 *   pedidas por outra cliente, mas também não saíram do estoque ainda.
 * - Disponível para novas clientes = estoque − reservado.
 * - Quando a V confirma o Pix, o estoque baixa de vez. Se o pedido expira ou é cancelado
 *   antes disso, a reserva some sozinha (é calculada a partir dos pedidos em aberto).
 */

export type Stock = Readonly<Record<string, number>>;
/** Por tamanho: unidades disponíveis, ou null = sob demanda (sem limite). */
export type Availability = Record<string, number | null>;

export const MAX_STOCK_PER_SIZE = 999;
/** A partir de quantas unidades a vitrine avisa "últimas unidades". */
export const LOW_STOCK_THRESHOLD = 3;

export function availability(
  sizes: readonly string[],
  stock: Stock,
  reserved: Readonly<Record<string, number>>,
): Availability {
  const result: Availability = {};
  for (const size of sizes) {
    const units = stock[size];
    result[size] = units === undefined ? null : Math.max(0, units - (reserved[size] ?? 0));
  }
  return result;
}

/** Tamanhos que ainda podem ser pedidos, na ordem original. */
export function availableSizes(sizes: readonly string[], avail: Availability): string[] {
  return sizes.filter((s) => avail[s] === null || (avail[s] ?? 0) > 0);
}

/** Mantém só tamanhos que a peça tem e quantidades inteiras válidas. */
export function cleanStock(
  sizes: readonly string[],
  input: Record<string, unknown>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const size of sizes) {
    const value = input[size];
    if (value === undefined || value === null || value === "") continue;
    const n = Number(value);
    if (Number.isInteger(n) && n >= 0 && n <= MAX_STOCK_PER_SIZE) out[size] = n;
  }
  return out;
}

export type StockShortage = { size: string; wanted: number; left: number };

/** Verifica se cabe `wanted` unidades; retorna o que falta, ou null se cabe. */
export function checkAvailable(
  avail: Availability,
  size: string,
  wanted: number,
): StockShortage | null {
  const left = avail[size];
  if (left === null || left === undefined) return null;
  return wanted <= left ? null : { size, wanted, left };
}

/** Baixa definitiva ao confirmar o Pix. Lança se faltar estoque. */
export function decrementStock(
  stock: Stock,
  size: string,
  quantity: number,
): Record<string, number> {
  const units = stock[size];
  if (units === undefined) return { ...stock }; // sob demanda
  if (units < quantity) {
    throw new RangeError(`Estoque insuficiente no tamanho ${size}: restam ${units}`);
  }
  return { ...stock, [size]: units - quantity };
}

/** Devolve unidades ao estoque (ex.: pedido já pago cancelado). */
export function incrementStock(
  stock: Stock,
  size: string,
  quantity: number,
): Record<string, number> {
  const units = stock[size];
  if (units === undefined) return { ...stock };
  return { ...stock, [size]: Math.min(MAX_STOCK_PER_SIZE, units + quantity) };
}

/** Resumo para o painel: "5 un.", "Esgotada", "Sob demanda". */
export function stockSummary(sizes: readonly string[], avail: Availability): string {
  const values = sizes.map((s) => avail[s]);
  if (values.some((v) => v === null)) {
    const counted = values.filter((v): v is number => v !== null);
    return counted.length
      ? `${counted.reduce((a, b) => a + b, 0)} un. + sob demanda`
      : "Sob demanda";
  }
  const total = (values as number[]).reduce((a, b) => a + b, 0);
  return total === 0 ? "Esgotada" : `${total} un.`;
}
