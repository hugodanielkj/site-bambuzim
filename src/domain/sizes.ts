/**
 * Tamanhos de roupa de bebê/infantil, na ordem em que aparecem nas araras.
 * "RN" corresponde ao "NB" (newborn) das etiquetas americanas.
 */
export const SIZE_PRESETS = [
  "RN",
  "0-3M",
  "3M",
  "3-6M",
  "6M",
  "6-9M",
  "9M",
  "12M",
  "18M",
  "24M",
  "2T",
  "3T",
  "4T",
  "5T",
  "4",
  "5",
  "6",
  "7",
  "8",
  "10",
  "12",
] as const;

export const MAX_SIZE_LABEL_LENGTH = 12;

export function normalizeSize(size: string): string {
  const trimmed = size.trim().toUpperCase().replace(/\s+/g, "");
  return trimmed === "NB" ? "RN" : trimmed;
}

const order = new Map<string, number>(SIZE_PRESETS.map((s, i) => [s, i]));

/** Ordena tamanhos na ordem natural da arara; tamanhos desconhecidos vão ao fim. */
export function sortSizes(sizes: readonly string[]): string[] {
  return [...new Set(sizes.map(normalizeSize))].filter(Boolean).sort((a, b) => {
    const ia = order.get(a) ?? Number.MAX_SAFE_INTEGER;
    const ib = order.get(b) ?? Number.MAX_SAFE_INTEGER;
    return ia - ib || a.localeCompare(b, "pt-BR", { numeric: true });
  });
}
