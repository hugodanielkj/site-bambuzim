import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { generateOrderCode, generatePublicToken } from "@/domain/order-code";
import { sortSizes } from "@/domain/sizes";
import { messages, whatsappLink } from "@/domain/whatsapp";

describe("sortSizes", () => {
  it("ordena como na arara, remove duplicados e traduz NB para RN", () => {
    expect(sortSizes(["24M", "6M", "nb", "3T", "6M", "XG"])).toEqual([
      "RN",
      "6M",
      "24M",
      "3T",
      "XG",
    ]);
  });
});

describe("códigos de pedido", () => {
  it("gera código curto sem caracteres ambíguos", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateOrderCode(randomBytes)).toMatch(/^BZ[2-9A-HJKMNP-Z]{4}$/);
    }
  });

  it("gera token de URL longo e seguro", () => {
    const token = generatePublicToken(randomBytes);
    expect(token).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(generatePublicToken(randomBytes)).not.toBe(token);
  });
});

describe("whatsapp", () => {
  it("monta link wa.me com texto codificado", () => {
    expect(whatsappLink("+55 (11) 98765-4321", "Oi & tchau")).toBe(
      "https://wa.me/5511987654321?text=Oi%20%26%20tchau",
    );
  });

  it("usa o primeiro nome da cliente", () => {
    const text = messages.paymentConfirmed({
      code: "BZ7K4Q",
      customerName: "Ana Paula Souza",
      totalCents: 18990,
      url: "http://x/pedido/abc",
    });
    expect(text).toContain("Oi, Ana!");
    expect(text).toContain("BZ7K4Q");
  });

  it("menciona o reembolso no aviso de retirada quando há peça não encontrada", () => {
    const order = { code: "BZ1", customerName: "Bia", totalCents: 100, url: "u" };
    expect(messages.readyForPickup(order, "Moema", 4990)).toContain("R$ 49,90");
    expect(messages.readyForPickup(order, "Moema")).not.toContain("devolver");
  });
});
