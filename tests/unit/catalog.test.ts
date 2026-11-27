import { describe, expect, it } from "vitest";
import {
  ONE_SIZE,
  catalogFacets,
  filterCatalog,
  findCategory,
  genderLabel,
  isOneSize,
  type CatalogItem,
} from "@/domain/catalog";
import { normalizeSize, sortSizes } from "@/domain/sizes";

const item = (overrides: Partial<CatalogItem> & { name: string }) => ({
  audience: "bebes" as const,
  category: "roupas",
  gender: "unissex" as const,
  sizes: ["6M"],
  ...overrides,
});

const CATALOG = [
  item({ name: "body unissex", sizes: ["RN", "3M"] }),
  item({ name: "vestido", gender: "feminino", sizes: ["12M"] }),
  item({ name: "moletom", gender: "masculino", sizes: ["6M", "12M"] }),
  item({ name: "mochila", category: "mochilas", gender: "masculino", sizes: [ONE_SIZE] }),
  item({ name: "relógio", audience: "adultos", category: "relogios", sizes: [ONE_SIZE] }),
  item({
    name: "perfume",
    audience: "adultos",
    category: "perfumes",
    gender: "feminino",
    sizes: [ONE_SIZE],
  }),
];

const names = (items: { name: string }[]) => items.map((i) => i.name);

describe("filterCatalog", () => {
  it("separa bebês de mamães & papais", () => {
    expect(names(filterCatalog(CATALOG, { audience: "adultos" }))).toEqual(["relógio", "perfume"]);
  });

  it("filtra por tipo", () => {
    expect(names(filterCatalog(CATALOG, { audience: "bebes", category: "mochilas" }))).toEqual([
      "mochila",
    ]);
  });

  it("gênero inclui as peças unissex", () => {
    expect(names(filterCatalog(CATALOG, { audience: "bebes", gender: "feminino" }))).toEqual([
      "body unissex",
      "vestido",
    ]);
  });

  it("combina gênero e tamanho", () => {
    expect(
      names(filterCatalog(CATALOG, { audience: "bebes", gender: "masculino", size: "12M" })),
    ).toEqual(["moletom"]);
  });
});

describe("catalogFacets", () => {
  it("lista só públicos e tipos que têm peças, na ordem da taxonomia", () => {
    const facets = catalogFacets(CATALOG, { audience: "bebes" }, sortSizes);
    expect(facets.audiences).toEqual(["bebes", "adultos"]);
    expect(facets.categories.map((c) => c.slug)).toEqual(["roupas", "mochilas"]);
    expect(facets.genders).toEqual(["feminino", "masculino"]);
  });

  it("tamanhos respeitam os outros filtros e escondem o 'Único'", () => {
    const all = catalogFacets(CATALOG, { audience: "bebes" }, sortSizes);
    expect(all.sizes).toEqual(["RN", "3M", "6M", "12M"]);

    const girls = catalogFacets(CATALOG, { audience: "bebes", gender: "feminino" }, sortSizes);
    expect(girls.sizes).toEqual(["RN", "3M", "12M"]);
  });

  it("não oferece tipo que levaria a vitrine vazia com o tamanho escolhido", () => {
    const facets = catalogFacets(CATALOG, { audience: "bebes", size: "12M" }, sortSizes);
    expect(facets.categories.map((c) => c.slug)).toEqual(["roupas"]);
  });

  it("sem gênero para filtrar quando tudo é unissex", () => {
    const facets = catalogFacets(
      [item({ name: "a" }), item({ name: "b", category: "garrafinhas" })],
      { audience: "bebes" },
      sortSizes,
    );
    expect(facets.genders).toEqual([]);
  });
});

describe("taxonomia e tamanho único", () => {
  it("tipos dependem do público", () => {
    expect(findCategory("adultos", "relogios")?.hasSizes).toBe(false);
    expect(findCategory("bebes", "relogios")).toBeUndefined();
    expect(findCategory("bebes", "garrafinhas")?.hasSizes).toBe(false);
  });

  it("gênero tem nome por público", () => {
    expect(genderLabel("bebes", "feminino")).toBe("Menina");
    expect(genderLabel("adultos", "masculino")).toBe("Papai");
  });

  it("'Único' sobrevive à normalização e vem primeiro", () => {
    expect(normalizeSize("único")).toBe(ONE_SIZE);
    expect(isOneSize([ONE_SIZE])).toBe(true);
    expect(isOneSize(["M"])).toBe(false);
    expect(sortSizes(["L", "xs", "M"])).toEqual(["XS", "M", "L"]);
  });
});
