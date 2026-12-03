import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { products } from "@/server/db/schema";
import { UserFacingError } from "@/server/errors";
import {
  cancelOrder,
  confirmPayment,
  createOrder,
  expireOverdueOrders,
  getDashboard,
  getOrder,
  getOrderByToken,
  getShoppingList,
  markPickedUp,
  reopenExpiredOrder,
  reportPayment,
  setItemsStatus,
} from "@/server/services/orders.service";
import { updateStoreSettings, DEFAULT_SETTINGS } from "@/server/services/settings.service";

async function seedProduct(overrides: Partial<typeof products.$inferInsert> = {}) {
  const [p] = await db()
    .insert(products)
    .values({
      name: "Macacão urso",
      brand: "Carter's",
      store: "Carter's Outlet",
      priceCents: 8990,
      sizes: ["3M", "6M", "9M"],
      ...overrides,
    })
    .returning();
  return p!;
}

const customer = { customerName: "Ana Paula", customerPhone: "(11) 98765-4321" };

async function orderIdFromToken(token: string) {
  const order = await getOrderByToken(token);
  return order!.id;
}

beforeEach(async () => {
  await db().execute(sql`TRUNCATE order_items, orders, product_photos, products, settings CASCADE`);
});

describe("createOrder", () => {
  it("usa o preço do banco e junta linhas repetidas", async () => {
    const p = await seedProduct();
    const { publicToken, code } = await createOrder({
      ...customer,
      items: [
        { productId: p.id, size: "6M", quantity: 1 },
        { productId: p.id, size: "6m", quantity: 2 },
        { productId: p.id, size: "9M", quantity: 1 },
      ],
    });

    const order = await getOrderByToken(publicToken);
    expect(order?.code).toBe(code);
    expect(order?.customerPhone).toBe("5511987654321");
    expect(order?.status).toBe("aguardando_pagamento");
    expect(order?.items).toHaveLength(2);
    expect(order?.items.find((i) => i.size === "6M")?.quantity).toBe(3);
    expect(order?.totalCents).toBe(8990 * 4);
  });

  it("recusa tamanho que a peça não tem", async () => {
    const p = await seedProduct();
    await expect(
      createOrder({ ...customer, items: [{ productId: p.id, size: "24M", quantity: 1 }] }),
    ).rejects.toThrow(UserFacingError);
  });

  it("recusa peça oculta", async () => {
    const p = await seedProduct({ isVisible: false });
    await expect(
      createOrder({ ...customer, items: [{ productId: p.id, size: "6M", quantity: 1 }] }),
    ).rejects.toThrow(/não está mais disponível/);
  });

  it("recusa pedidos quando a rodada está fechada", async () => {
    const p = await seedProduct();
    await updateStoreSettings({ ...DEFAULT_SETTINGS, ordersOpen: false });
    await expect(
      createOrder({ ...customer, items: [{ productId: p.id, size: "6M", quantity: 1 }] }),
    ).rejects.toThrow(/encerrados/);
  });

  it("recusa WhatsApp inválido", async () => {
    const p = await seedProduct();
    await expect(
      createOrder({
        customerName: "Ana",
        customerPhone: "123",
        items: [{ productId: p.id, size: "6M", quantity: 1 }],
      }),
    ).rejects.toThrow(/WhatsApp inválido/);
  });
});

describe("ciclo completo do pedido", () => {
  it("Pix → compra na loja → retirada", async () => {
    const macacao = await seedProduct();
    const body = await seedProduct({
      name: "Body listrado",
      store: "GAP Outlet",
      priceCents: 4990,
    });
    const { publicToken } = await createOrder({
      ...customer,
      items: [
        { productId: macacao.id, size: "6M", quantity: 1 },
        { productId: body.id, size: "3M", quantity: 1 },
      ],
    });
    const id = await orderIdFromToken(publicToken);

    // Antes do pagamento, nada aparece na lista de compras.
    expect((await getShoppingList()).toBuy).toHaveLength(0);

    await reportPayment(publicToken);
    await reportPayment(publicToken); // idempotente
    expect((await getDashboard()).paymentToConfirm).toBe(1);

    await confirmPayment(id);
    const list = await getShoppingList();
    expect(list.toBuy.map((s) => s.store)).toEqual(["Carter's Outlet", "GAP Outlet"]);
    expect((await getDashboard()).unitsToBuy).toBe(2);

    const order = (await getOrder(id))!;
    const [first, second] = order.items;

    await setItemsStatus([first!.id], "comprado");
    expect((await getOrder(id))!.status).toBe("pago");

    await setItemsStatus([second!.id], "indisponivel");
    expect((await getOrder(id))!.status).toBe("pronto_retirada");

    // Desfazer volta o pedido para "pago".
    await setItemsStatus([second!.id], "pendente");
    expect((await getOrder(id))!.status).toBe("pago");
    await setItemsStatus([second!.id], "comprado");

    await markPickedUp(id, true);
    const done = (await getOrder(id))!;
    expect(done.status).toBe("retirado");
    expect(done.paidAt).not.toBeNull();
    expect(done.pickedUpAt).not.toBeNull();
  });

  it("não deixa marcar peça comprada antes do Pix confirmado", async () => {
    const p = await seedProduct();
    const { publicToken } = await createOrder({
      ...customer,
      items: [{ productId: p.id, size: "6M", quantity: 1 }],
    });
    const order = (await getOrderByToken(publicToken))!;
    await expect(setItemsStatus([order.items[0]!.id], "comprado")).rejects.toThrow(/não está pago/);
  });

  it("pedido cancelado não pode ser pago", async () => {
    const p = await seedProduct();
    const { publicToken } = await createOrder({
      ...customer,
      items: [{ productId: p.id, size: "6M", quantity: 1 }],
    });
    const id = await orderIdFromToken(publicToken);
    await cancelOrder(id);
    await expect(confirmPayment(id)).rejects.toThrow(/Não é possível/);
  });
});

describe("expiração de pedidos não pagos", () => {
  async function newOrder() {
    const p = await seedProduct();
    const { publicToken } = await createOrder({
      ...customer,
      items: [{ productId: p.id, size: "6M", quantity: 1 }],
    });
    return { publicToken, id: await orderIdFromToken(publicToken) };
  }

  async function makeOverdue(id: string) {
    await db().execute(
      sql`UPDATE orders SET payment_due_at = now() - interval '1 minute' WHERE id = ${id}`,
    );
  }

  it("usa o prazo configurado em Ajustes", async () => {
    await updateStoreSettings({ ...DEFAULT_SETTINGS, paymentWindowMinutes: 120 });
    const { id } = await newOrder();
    const order = (await getOrder(id))!;
    const hours = (order.paymentDueAt.getTime() - order.createdAt.getTime()) / 3_600_000;
    expect(hours).toBeCloseTo(2, 1); // 120 minutos
  });

  it("expira quem passou do prazo sem pagar, e só esses", async () => {
    const vencido = await newOrder();
    const emDia = await newOrder();
    const informado = await newOrder();
    await reportPayment(informado.publicToken);
    await makeOverdue(vencido.id);
    await makeOverdue(informado.id);

    expect(await expireOverdueOrders()).toBe(1);
    expect(await getOrder(vencido.id)).toMatchObject({
      status: "cancelado",
      cancelReason: "expirado",
    });
    expect((await getOrder(emDia.id))!.status).toBe("aguardando_pagamento");
    // "Já paguei" nunca expira: a V precisa conferir.
    expect((await getOrder(informado.id))!.status).toBe("pagamento_informado");
  });

  it("expira sozinho ao abrir a página do pedido e não aceita mais 'Já paguei'", async () => {
    const { publicToken, id } = await newOrder();
    await makeOverdue(id);
    expect((await getOrderByToken(publicToken))!.status).toBe("cancelado");
    await expect(reportPayment(publicToken)).rejects.toThrow(/prazo/);
  });

  it("a V pode reabrir um pedido expirado e confirmar o Pix", async () => {
    const { id } = await newOrder();
    await makeOverdue(id);
    await expireOverdueOrders();

    await reopenExpiredOrder(id);
    const reopened = (await getOrder(id))!;
    expect(reopened.status).toBe("aguardando_pagamento");
    expect(reopened.paymentDueAt.getTime()).toBeGreaterThan(Date.now());

    await confirmPayment(id);
    expect((await getOrder(id))!.status).toBe("pago");
  });

  it("cancelamento pela V fica registrado como manual e não pode ser reaberto", async () => {
    const { id } = await newOrder();
    await cancelOrder(id);
    expect((await getOrder(id))!.cancelReason).toBe("manual");
    await expect(reopenExpiredOrder(id)).rejects.toThrow(/expiraram/);
  });
});
