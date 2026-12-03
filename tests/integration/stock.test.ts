import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { products } from "@/server/db/schema";
import {
  cancelOrder,
  confirmPayment,
  createOrder,
  getOrderByToken,
  reopenExpiredOrder,
} from "@/server/services/orders.service";
import { getCatalog, getProduct } from "@/server/services/products.service";
import { expireOverdueOrders } from "@/server/services/reservations";

const customer = { customerName: "Ana", customerPhone: "(11) 98765-4321" };

async function seedProduct(stock: Record<string, number>, sizes = ["6M", "9M"]) {
  const [p] = await db()
    .insert(products)
    .values({ name: "Macacão", store: "Loja", priceCents: 5000, sizes, stock })
    .returning();
  return p!;
}

const order = (productId: string, size: string, quantity = 1) =>
  createOrder({ ...customer, items: [{ productId, size, quantity }] });

async function stockOf(id: string) {
  return (await getProduct(id, { includeHidden: true }))!;
}

beforeEach(async () => {
  await db().execute(sql`TRUNCATE order_items, orders, product_photos, products, settings CASCADE`);
});

describe("reserva ao pedir", () => {
  it("não deixa pedir mais do que o disponível, contando pedidos aguardando Pix", async () => {
    const p = await seedProduct({ "6M": 2 });
    await order(p.id, "6M");
    await order(p.id, "6M");
    await expect(order(p.id, "6M")).rejects.toThrow(/esgotou/);
    await expect(order(p.id, "9M", 7)).resolves.toBeTruthy(); // 9M sob demanda
  });

  it("avisa quantas sobraram quando a cliente pede demais", async () => {
    const p = await seedProduct({ "6M": 3 });
    await expect(order(p.id, "6M", 5)).rejects.toThrow(/restam 3 unidades/);
  });

  it("esgotado some da vitrine; tamanho esgotado some dos filtros", async () => {
    const p = await seedProduct({ "6M": 1, "9M": 1 });
    await order(p.id, "6M");
    let catalog = await getCatalog({ audience: "bebes" });
    expect(catalog.products[0]?.sizes).toEqual(["9M"]);
    expect(catalog.facets.sizes).toEqual(["9M"]);

    await order(p.id, "9M");
    catalog = await getCatalog({ audience: "bebes" });
    expect(catalog.products).toHaveLength(0);
  });

  it("pedido expirado libera a reserva", async () => {
    const p = await seedProduct({ "6M": 1 });
    const { publicToken } = await order(p.id, "6M");
    await db().execute(sql`UPDATE orders SET payment_due_at = now() - interval '1 second'`);
    await expect(order(p.id, "6M")).resolves.toBeTruthy(); // expira o anterior e reserva
    expect((await getOrderByToken(publicToken))!.status).toBe("cancelado");
  });
});

describe("baixa ao confirmar o Pix", () => {
  it("confirmar baixa o estoque; cancelar pedido pago devolve", async () => {
    const p = await seedProduct({ "6M": 3 });
    const { publicToken } = await order(p.id, "6M", 2);
    const id = (await getOrderByToken(publicToken))!.id;

    expect((await stockOf(p.id)).available["6M"]).toBe(1); // reservado, estoque intacto
    expect((await stockOf(p.id)).stock["6M"]).toBe(3);

    await confirmPayment(id);
    expect((await stockOf(p.id)).stock["6M"]).toBe(1); // vendido
    expect((await stockOf(p.id)).available["6M"]).toBe(1);

    await cancelOrder(id);
    expect((await stockOf(p.id)).stock["6M"]).toBe(3); // devolvido
  });

  it("cancelar pedido não pago não mexe no estoque (só solta a reserva)", async () => {
    const p = await seedProduct({ "6M": 1 });
    const { publicToken } = await order(p.id, "6M");
    await cancelOrder((await getOrderByToken(publicToken))!.id);
    const product = await stockOf(p.id);
    expect(product.stock["6M"]).toBe(1);
    expect(product.available["6M"]).toBe(1);
  });

  it("não reabre pedido expirado se a peça foi reservada por outra cliente", async () => {
    const p = await seedProduct({ "6M": 1 });
    const { publicToken } = await order(p.id, "6M");
    const id = (await getOrderByToken(publicToken))!.id;
    await db().execute(sql`UPDATE orders SET payment_due_at = now() - interval '1 second'`);
    await expireOverdueOrders();
    await order(p.id, "6M"); // outra cliente pegou a última
    await expect(reopenExpiredOrder(id)).rejects.toThrow(/esgotou/);
  });
});
