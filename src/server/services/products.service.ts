import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { z } from "zod";
import {
  AUDIENCES,
  GENDERS,
  ONE_SIZE,
  catalogFacets,
  filterCatalog,
  findCategory,
  type CatalogFacets,
  type CatalogFilter,
} from "@/domain/catalog";
import { MAX_SIZE_LABEL_LENGTH, sortSizes } from "@/domain/sizes";
import { availableSizes, cleanStock, type Availability } from "@/domain/stock";
import { db } from "../db/client";
import { orderItems, productPhotos, products } from "../db/schema";
import { UserFacingError } from "../errors";
import { storeProductPhoto } from "../storage/images";
import { storage } from "../storage/storage";
import { availabilityFor, expireOverdueOrders } from "./reservations";

export const MAX_PHOTOS = 5;

export type ProductPhoto = { id: string; storageKey: string; width: number; height: number };
/**
 * `available`: unidades disponíveis por tamanho (estoque − reservas; null = sob demanda).
 * `orderableSizes`: tamanhos que ainda podem ser pedidos (com unidade sobrando).
 */
export type Product = typeof products.$inferSelect & {
  photos: ProductPhoto[];
  available: Availability;
  orderableSizes: string[];
};

async function attachPhotos(rows: (typeof products.$inferSelect)[]): Promise<Product[]> {
  if (rows.length === 0) return [];
  const avail = await availabilityFor(db(), rows);
  const photos = await db()
    .select()
    .from(productPhotos)
    .where(
      inArray(
        productPhotos.productId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(productPhotos.position));

  const byProduct = new Map<string, ProductPhoto[]>();
  for (const p of photos) {
    const list = byProduct.get(p.productId) ?? [];
    list.push({ id: p.id, storageKey: p.storageKey, width: p.width, height: p.height });
    byProduct.set(p.productId, list);
  }
  return rows.map((r) => {
    const available = avail.get(r.id) ?? {};
    return {
      ...r,
      photos: byProduct.get(r.id) ?? [],
      available,
      orderableSizes: availableSizes(r.sizes, available),
    };
  });
}

/** Vitrine: só peças visíveis e com algum tamanho disponível, mais novas primeiro. */
export async function listVisibleProducts(): Promise<Product[]> {
  await expireOverdueOrders(); // libera reservas vencidas antes de calcular o disponível
  const rows = await db()
    .select()
    .from(products)
    .where(eq(products.isVisible, true))
    .orderBy(desc(products.createdAt));
  return (await attachPhotos(rows)).filter((p) => p.orderableSizes.length > 0);
}

/**
 * Vitrine filtrada + opções de filtro disponíveis.
 * O catálogo de uma rodada tem dezenas/centenas de peças: filtrar em memória mantém
 * a regra num só lugar (domain/catalog.ts, testada) e permite calcular as opções.
 */
export async function getCatalog(
  filter: CatalogFilter,
): Promise<{ products: Product[]; facets: CatalogFacets }> {
  // Na vitrine, "tamanhos" são só os que ainda dá para pedir (esgotados somem do filtro).
  const all = (await listVisibleProducts()).map((p) => ({ ...p, sizes: p.orderableSizes }));
  return {
    products: filterCatalog(all, filter),
    facets: catalogFacets(all, filter, sortSizes),
  };
}

export async function getProduct(
  id: string,
  options: { includeHidden?: boolean } = {},
): Promise<Product | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const conditions = [eq(products.id, id)];
  if (!options.includeHidden) conditions.push(eq(products.isVisible, true));
  await expireOverdueOrders();
  const rows = await db()
    .select()
    .from(products)
    .where(and(...conditions))
    .limit(1);
  const [product] = await attachPhotos(rows);
  return product ?? null;
}

export async function listAllProducts(): Promise<Product[]> {
  const rows = await db().select().from(products).orderBy(desc(products.createdAt));
  return attachPhotos(rows);
}

/** Sugestões para o formulário (a V costuma repetir a mesma loja/marca várias vezes seguidas). */
export async function listKnownStoresAndBrands(): Promise<{
  stores: string[];
  brands: string[];
  lastStore: string;
}> {
  const rows = await db()
    .select({ store: products.store, brand: products.brand, createdAt: products.createdAt })
    .from(products)
    .orderBy(desc(products.createdAt))
    .limit(300);
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
  return {
    stores: unique(rows.map((r) => r.store)),
    brands: unique(rows.map((r) => r.brand)),
    lastStore: rows[0]?.store ?? "",
  };
}

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Dê um nome para a peça").max(80, "Nome muito longo"),
    brand: z.string().trim().max(40),
    description: z.string().trim().max(500),
    store: z.string().trim().max(80),
    priceCents: z
      .number({ message: "Informe o preço" })
      .int()
      .positive("Informe o preço")
      .max(10_000_00, "Preço muito alto"),
    sizes: z
      .array(z.string().trim().min(1).max(MAX_SIZE_LABEL_LENGTH))
      .min(1, "Escolha pelo menos um tamanho")
      .max(25)
      .transform((sizes) => {
        const sorted = sortSizes(sizes);
        // "Único" não se mistura com outros tamanhos.
        return sorted.length > 1 ? sorted.filter((s) => s !== ONE_SIZE) : sorted;
      }),
    audience: z.enum(AUDIENCES, { message: "Escolha para quem é" }),
    category: z.string().trim().min(1, "Escolha o tipo de produto"),
    gender: z.enum(GENDERS, { message: "Escolha o gênero" }),
    /** Quantidade por tamanho; tamanho sem número = sob demanda. */
    stock: z.record(z.string(), z.unknown()).default({}),
    isVisible: z.boolean(),
  })
  .transform((p) => ({ ...p, stock: cleanStock(p.sizes, p.stock) }))
  .refine((p) => findCategory(p.audience, p.category), {
    message: "Esse tipo de produto não existe para esse público",
    path: ["category"],
  });
export type ProductInput = z.input<typeof productInputSchema>;

/** Ordem final das fotos: fotos já existentes (por id) ou novas (índice em `newFiles`). */
export type PhotoSlot = { existingId: string } | { newIndex: number };

export async function saveProduct(params: {
  id?: string;
  input: ProductInput;
  photoSlots: PhotoSlot[];
  newFiles: File[];
}): Promise<{ id: string }> {
  const input = productInputSchema.parse(params.input);
  const { photoSlots, newFiles } = params;

  if (photoSlots.length === 0) throw new UserFacingError("Adicione pelo menos uma foto");
  if (photoSlots.length > MAX_PHOTOS) throw new UserFacingError(`No máximo ${MAX_PHOTOS} fotos`);

  const existing = params.id ? await getProduct(params.id, { includeHidden: true }) : null;
  if (params.id && !existing) throw new UserFacingError("Peça não encontrada");
  const productId = existing?.id ?? randomUUID();

  const existingIds = new Set(existing?.photos.map((p) => p.id) ?? []);
  for (const slot of photoSlots) {
    if ("existingId" in slot && !existingIds.has(slot.existingId)) {
      throw new UserFacingError("Foto inválida, recarregue a página");
    }
    if ("newIndex" in slot && !newFiles[slot.newIndex]) {
      throw new UserFacingError("Foto inválida, recarregue a página");
    }
  }

  // 1) Processa e grava as fotos novas fora da transação (I/O de disco).
  const stored = new Map<number, Awaited<ReturnType<typeof storeProductPhoto>>>();
  try {
    for (const slot of photoSlots) {
      if ("newIndex" in slot) {
        stored.set(slot.newIndex, await storeProductPhoto(productId, newFiles[slot.newIndex]!));
      }
    }
  } catch (error) {
    await Promise.all([...stored.values()].map((p) => storage().deletePrefix(p.storageKey)));
    throw error;
  }

  const keptIds = new Set(photoSlots.flatMap((s) => ("existingId" in s ? [s.existingId] : [])));
  const removed = existing?.photos.filter((p) => !keptIds.has(p.id)) ?? [];

  // 2) Grava tudo no banco de forma atômica.
  await db().transaction(async (tx) => {
    if (existing) {
      await tx.update(products).set(input).where(eq(products.id, productId));
    } else {
      await tx.insert(products).values({ id: productId, ...input });
    }
    if (removed.length) {
      await tx.delete(productPhotos).where(
        inArray(
          productPhotos.id,
          removed.map((p) => p.id),
        ),
      );
    }
    for (const [position, slot] of photoSlots.entries()) {
      if ("existingId" in slot) {
        await tx
          .update(productPhotos)
          .set({ position })
          .where(eq(productPhotos.id, slot.existingId));
      } else {
        const photo = stored.get(slot.newIndex)!;
        await tx.insert(productPhotos).values({ productId, position, ...photo });
      }
    }
  });

  // 3) Apaga do disco as fotos removidas que nenhum pedido usa como miniatura.
  await deleteUnreferencedPhotoFiles(removed.map((p) => p.storageKey));
  return { id: productId };
}

async function deleteUnreferencedPhotoFiles(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  const referenced = await db()
    .selectDistinct({ key: orderItems.photoKey })
    .from(orderItems)
    .where(and(isNotNull(orderItems.photoKey), inArray(orderItems.photoKey, keys)));
  const keep = new Set(referenced.map((r) => r.key));
  await Promise.all(keys.filter((k) => !keep.has(k)).map((k) => storage().deletePrefix(k)));
}

export async function setProductVisibility(id: string, isVisible: boolean): Promise<void> {
  await db().update(products).set({ isVisible }).where(eq(products.id, id));
}

/**
 * Apaga a peça. Se já existe pedido com ela, os pedidos continuam íntegros
 * (guardam cópia de nome, preço e miniatura).
 */
export async function deleteProduct(id: string): Promise<void> {
  const product = await getProduct(id, { includeHidden: true });
  if (!product) return;
  await db().delete(products).where(eq(products.id, id));
  await deleteUnreferencedPhotoFiles(product.photos.map((p) => p.storageKey));
}
