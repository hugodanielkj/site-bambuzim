import { rm } from "node:fs/promises";
import { sql } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ONE_SIZE } from "@/domain/catalog";
import { db } from "@/server/db/client";
import { getCatalog, saveProduct, type ProductInput } from "@/server/services/products.service";

async function photo(): Promise<File> {
  const buffer = await sharp({
    create: { width: 40, height: 50, channels: 3, background: "#e5ecd1" },
  })
    .jpeg()
    .toBuffer();
  return new File([new Uint8Array(buffer)], "foto.jpg", { type: "image/jpeg" });
}

const base: ProductInput = {
  name: "Peça",
  brand: "",
  description: "",
  store: "Loja",
  priceCents: 1000,
  sizes: ["6M"],
  audience: "bebes",
  category: "roupas",
  gender: "unissex",
  isVisible: true,
};

async function create(input: Partial<ProductInput>) {
  return saveProduct({
    input: { ...base, ...input },
    photoSlots: [{ newIndex: 0 }],
    newFiles: [await photo()],
  });
}

beforeEach(async () => {
  await db().execute(sql`TRUNCATE order_items, orders, product_photos, products CASCADE`);
});

afterAll(async () => {
  await rm("./storage-test", { recursive: true, force: true });
});

describe("saveProduct com público, tipo e gênero", () => {
  it("salva um produto de mamães & papais com tamanho único", async () => {
    await create({
      name: "Perfume",
      audience: "adultos",
      category: "perfumes",
      gender: "feminino",
      sizes: [ONE_SIZE],
    });
    const { products } = await getCatalog({ audience: "adultos" });
    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({
      category: "perfumes",
      gender: "feminino",
      sizes: [ONE_SIZE],
    });
  });

  it("recusa tipo que não pertence ao público", async () => {
    await expect(create({ audience: "bebes", category: "relogios" })).rejects.toThrow(
      /não existe para esse público/,
    );
  });

  it("tira o 'Único' quando há outros tamanhos", async () => {
    await create({ sizes: [ONE_SIZE, "3M", "RN"] });
    const { products } = await getCatalog({ audience: "bebes" });
    expect(products[0]?.sizes).toEqual(["RN", "3M"]);
  });
});

describe("getCatalog", () => {
  it("filtra e calcula as opções de filtro", async () => {
    await create({ name: "Vestido", gender: "feminino", sizes: ["12M"] });
    await create({ name: "Mochila", category: "mochilas", gender: "masculino", sizes: [ONE_SIZE] });
    await create({ name: "Relógio", audience: "adultos", category: "relogios", sizes: [ONE_SIZE] });

    const { products, facets } = await getCatalog({ audience: "bebes", gender: "feminino" });
    expect(products.map((p) => p.name)).toEqual(["Vestido"]);
    expect(facets.audiences).toEqual(["bebes", "adultos"]);
    expect(facets.genders).toEqual(["feminino", "masculino"]);
    expect(facets.sizes).toEqual(["12M"]);
  });
});
