import { describe, expect, it } from "vitest";
import {
  assertTransition,
  canTransition,
  refundDueCents,
  statusAfterItemsChange,
} from "@/domain/order-status";

describe("transições de pedido", () => {
  it("segue o caminho feliz", () => {
    expect(canTransition("aguardando_pagamento", "pagamento_informado")).toBe(true);
    expect(canTransition("pagamento_informado", "pago")).toBe(true);
    expect(canTransition("pago", "pronto_retirada")).toBe(true);
    expect(canTransition("pronto_retirada", "retirado")).toBe(true);
  });

  it("não deixa pular o pagamento nem reabrir cancelado", () => {
    expect(canTransition("aguardando_pagamento", "pronto_retirada")).toBe(false);
    expect(canTransition("cancelado", "pago")).toBe(false);
    expect(() => assertTransition("retirado", "cancelado")).toThrow(/Não é possível/);
  });
});

describe("statusAfterItemsChange", () => {
  it("continua pago enquanto há peça pendente", () => {
    expect(statusAfterItemsChange("pago", [{ status: "comprado" }, { status: "pendente" }])).toBe(
      "pago",
    );
  });

  it("fica pronto quando tudo foi resolvido e algo foi comprado", () => {
    expect(
      statusAfterItemsChange("pago", [{ status: "comprado" }, { status: "indisponivel" }]),
    ).toBe("pronto_retirada");
  });

  it("não fica pronto se nada foi encontrado", () => {
    expect(statusAfterItemsChange("pago", [{ status: "indisponivel" }])).toBe("pago");
  });

  it("volta para pago quando a V desfaz uma compra", () => {
    expect(statusAfterItemsChange("pronto_retirada", [{ status: "pendente" }])).toBe("pago");
  });

  it("não mexe em pedidos não pagos", () => {
    expect(statusAfterItemsChange("aguardando_pagamento", [{ status: "comprado" }])).toBe(
      "aguardando_pagamento",
    );
  });
});

describe("refundDueCents", () => {
  const item = (status: "comprado" | "indisponivel", refundedAt: Date | null = null) => ({
    status,
    priceCents: 5000,
    quantity: 2,
    refundedAt,
  });

  it("soma só as peças não encontradas ainda não reembolsadas", () => {
    expect(
      refundDueCents("pronto_retirada", [
        item("comprado"),
        item("indisponivel"),
        item("indisponivel", new Date()),
      ]),
    ).toBe(10000);
  });

  it("é zero antes do pagamento", () => {
    expect(refundDueCents("aguardando_pagamento", [item("indisponivel")])).toBe(0);
  });
});
