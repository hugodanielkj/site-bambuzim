/**
 * Taxonomia do catálogo: para quem é (público), que tipo de produto é e gênero.
 *
 * Os tipos ficam aqui, em código, num só lugar: para incluir um novo tipo (ex.: "Bonés"),
 * basta acrescentar uma linha na lista do público. Não precisa de migração no banco,
 * porque o tipo é guardado como texto e validado por esta lista. Ver docs/adr/0008.
 */

export const AUDIENCES = ["bebes", "adultos"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_LABEL: Record<Audience, string> = {
  bebes: "Bebês",
  adultos: "Mamães & papais",
};

export const GENDERS = ["feminino", "masculino", "unissex"] as const;
export type Gender = (typeof GENDERS)[number];

const GENDER_LABELS: Record<Audience, Record<Gender, string>> = {
  bebes: { feminino: "Menina", masculino: "Menino", unissex: "Unissex" },
  adultos: { feminino: "Mamãe", masculino: "Papai", unissex: "Unissex" },
};

export function genderLabel(audience: Audience, gender: Gender): string {
  return GENDER_LABELS[audience][gender];
}

export type Category = {
  slug: string;
  label: string;
  /** Se este tipo costuma ter tamanhos (roupa) ou é tamanho único (garrafinha, perfume). */
  hasSizes: boolean;
};

export const CATEGORIES: Record<Audience, readonly Category[]> = {
  bebes: [
    { slug: "roupas", label: "Roupas", hasSizes: true },
    { slug: "mochilas", label: "Mochilas", hasSizes: false },
    { slug: "garrafinhas", label: "Garrafinhas", hasSizes: false },
    { slug: "acessorios", label: "Acessórios", hasSizes: false },
  ],
  adultos: [
    { slug: "relogios", label: "Relógios", hasSizes: false },
    { slug: "perfumes", label: "Perfumes", hasSizes: false },
    { slug: "beleza", label: "Beleza", hasSizes: false },
    { slug: "oculos", label: "Óculos", hasSizes: false },
    { slug: "bolsas", label: "Bolsas", hasSizes: false },
    { slug: "lingerie", label: "Lingerie & pijamas", hasSizes: true },
    { slug: "roupas", label: "Roupas", hasSizes: true },
    { slug: "acessorios", label: "Acessórios", hasSizes: false },
  ],
};

export function findCategory(audience: Audience, slug: string): Category | undefined {
  return CATEGORIES[audience].find((c) => c.slug === slug);
}

export function categoryLabel(audience: Audience, slug: string): string {
  return findCategory(audience, slug)?.label ?? slug;
}

/** Produtos sem tamanho (garrafinha, perfume, relógio) usam este "tamanho". */
export const ONE_SIZE = "Único";

export function isOneSize(sizes: readonly string[]): boolean {
  return sizes.length === 1 && sizes[0] === ONE_SIZE;
}

// ---------------------------------------------------------------------------
// Filtros da vitrine
// ---------------------------------------------------------------------------

export type CatalogItem = {
  audience: Audience;
  category: string;
  gender: Gender;
  sizes: readonly string[];
};

export type CatalogFilter = {
  audience: Audience;
  category?: string;
  /** "feminino" mostra também os unissex (e vice-versa). */
  gender?: Exclude<Gender, "unissex">;
  size?: string;
};

function matchesGender(item: Gender, wanted: CatalogFilter["gender"]): boolean {
  return !wanted || item === wanted || item === "unissex";
}

export function filterCatalog<T extends CatalogItem>(
  items: readonly T[],
  filter: CatalogFilter,
): T[] {
  return items.filter(
    (i) =>
      i.audience === filter.audience &&
      (!filter.category || i.category === filter.category) &&
      matchesGender(i.gender, filter.gender) &&
      (!filter.size || i.sizes.includes(filter.size)),
  );
}

export type CatalogFacets = {
  /** Públicos que têm alguma peça (o seletor só aparece se houver os dois). */
  audiences: Audience[];
  /** Tipos com peças no público escolhido, na ordem da taxonomia. */
  categories: Category[];
  /** Gêneros que fazem sentido filtrar (só aparece se houver peça não unissex). */
  genders: Exclude<Gender, "unissex">[];
  /** Tamanhos das peças que passam pelos outros filtros (sem "Único"). */
  sizes: string[];
};

/**
 * Opções de filtro disponíveis. Cada grupo considera os OUTROS filtros ativos,
 * para nunca oferecer uma opção que levaria a uma vitrine vazia.
 */
export function catalogFacets(
  items: readonly CatalogItem[],
  filter: CatalogFilter,
  sortSizes: (sizes: string[]) => string[],
): CatalogFacets {
  const audiences = AUDIENCES.filter((a) => items.some((i) => i.audience === a));
  const inAudience = items.filter((i) => i.audience === filter.audience);

  const categories = CATEGORIES[filter.audience].filter(
    (c) => filterCatalog(inAudience, { ...filter, category: c.slug }).length > 0,
  );

  const forGender = filterCatalog(inAudience, { ...filter, gender: undefined });
  const genders = (["feminino", "masculino"] as const).filter((g) =>
    forGender.some((i) => i.gender === g),
  );

  const forSize = filterCatalog(inAudience, { ...filter, size: undefined });
  const sizes = sortSizes(forSize.flatMap((i) => i.sizes).filter((s) => s !== ONE_SIZE));

  return { audiences, categories, genders, sizes };
}
