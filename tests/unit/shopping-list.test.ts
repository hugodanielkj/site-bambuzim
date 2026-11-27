import { describe, expect, it } from "vitest";
import { buildShoppingList, type ShoppingInputItem } from "@/domain/shopping-list";

const item = (overrides: Partial<ShoppingInputItem>): ShoppingInputItem => ({
  itemId: crypto.randomUUID(),
  orderCode: "BZAAAA",
  productId: "p1",
  productName: "Macacão urso",
  photoKey: null,
  store: "Carter's Outlet",
  size: "6M",
  quantity: 1,
  ...overrides,
});

describe("buildShoppingList", () => {
  it("agrupa por loja, peça e tamanho somando quantidades", () => {
    const list = buildShoppingList([
      item({ size: "9M", orderCode: "BZ1" }),
      item({ size: "6M", orderCode: "BZ2" }),
      item({ size: "6M", orderCode: "BZ3", quantity: 2 }),
      item({ productId: "p2", productName: "Body listrado", store: "GAP Outlet" }),
    ]);

    expect(list.map((s) => s.store)).toEqual(["Carter's Outlet", "GAP Outlet"]);
    const carter = list[0]!;
    expect(carter.totalQuantity).toBe(4);
    expect(carter.products[0]!.sizes).toEqual([
      expect.objectContaining({ size: "6M", quantity: 3, orderCodes: ["BZ2", "BZ3"] }),
      expect.objectContaining({ size: "9M", quantity: 1 }),
    ]);
  });

  it("coloca peças sem loja no fim", () => {
    const list = buildShoppingList([
      item({ store: "" }),
      item({ store: "Tommy", productId: "p3" }),
    ]);
    expect(list.map((s) => s.store)).toEqual(["Tommy", "Sem loja definida"]);
  });
});
