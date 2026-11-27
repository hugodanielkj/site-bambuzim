import { ONE_SIZE, type Audience } from "./catalog";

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

/** Tamanhos adultos: etiquetas americanas (XS–XL) e equivalentes brasileiros (PP–GG). */
export const ADULT_SIZE_PRESETS = ["XS", "PP", "S", "P", "M", "L", "G", "XL", "GG", "XXL"] as const;

/** Tamanhos mostrados de cara no cadastro (os demais ficam em "+ outros"). */
export const MAIN_SIZES: Record<Audience, readonly string[]> = {
  bebes: ["RN", "3M", "6M", "9M", "12M", "18M", "24M", "2T", "3T", "4T", "5T"],
  adultos: ["XS", "S", "M", "L", "XL"],
};

export const ALL_SIZES: Record<Audience, readonly string[]> = {
  bebes: SIZE_PRESETS,
  adultos: ADULT_SIZE_PRESETS,
};

export const MAX_SIZE_LABEL_LENGTH = 12;

export function normalizeSize(size: string): string {
  const trimmed = size.trim();
  if (trimmed.toLowerCase() === ONE_SIZE.toLowerCase()) return ONE_SIZE;
  const upper = trimmed.toUpperCase().replace(/\s+/g, "");
  return upper === "NB" ? "RN" : upper;
}

const order = new Map<string, number>(
  [ONE_SIZE, ...SIZE_PRESETS, ...ADULT_SIZE_PRESETS].map((s, i) => [s, i]),
);

/** Ordena tamanhos na ordem natural da arara; tamanhos desconhecidos vão ao fim. */
export function sortSizes(sizes: readonly string[]): string[] {
  return [...new Set(sizes.map(normalizeSize))].filter(Boolean).sort((a, b) => {
    const ia = order.get(a) ?? Number.MAX_SAFE_INTEGER;
    const ib = order.get(b) ?? Number.MAX_SAFE_INTEGER;
    return ia - ib || a.localeCompare(b, "pt-BR", { numeric: true });
  });
}
