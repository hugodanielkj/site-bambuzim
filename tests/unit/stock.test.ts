import { describe, expect, it } from "vitest";
import {
  availability,
  availableSizes,
  checkAvailable,
  cleanStock,
  decrementStock,
  incrementStock,
  stockSummary,
} from "@/domain/stock";

describe("estoque por tamanho", () => {
  const sizes = ["6M", "9M", "12M"];
  const stock = { "6M": 2, "9M": 3 }; // 12M sob demanda

  it("disponível = estoque − reservado; sem número = sob demanda", () => {
    expect(availability(sizes, stock, { "6M": 2, "9M": 1, "12M": 5 })).toEqual({
      "6M": 0,
      "9M": 2,
      "12M": null,
    });
  });

  it("tamanho esgotado sai da lista do que dá para pedir", () => {
    const avail = availability(sizes, stock, { "6M": 2 });
    expect(availableSizes(sizes, avail)).toEqual(["9M", "12M"]);
  });

  it("checa se cabe a quantidade pedida", () => {
    const avail = availability(sizes, stock, { "9M": 1 });
    expect(checkAvailable(avail, "9M", 2)).toBeNull();
    expect(checkAvailable(avail, "9M", 3)).toEqual({ size: "9M", wanted: 3, left: 2 });
    expect(checkAvailable(avail, "12M", 50)).toBeNull();
  });

  it("baixa ao vender e devolve ao desfazer", () => {
    expect(decrementStock(stock, "6M", 2)).toEqual({ "6M": 0, "9M": 3 });
    expect(() => decrementStock(stock, "6M", 3)).toThrow(/insuficiente/);
    expect(decrementStock(stock, "12M", 10)).toEqual(stock);
    expect(incrementStock({ "6M": 0 }, "6M", 1)).toEqual({ "6M": 1 });
  });

  it("limpa o que vem do formulário", () => {
    expect(cleanStock(["6M", "9M"], { "6M": 2, "9M": "", "3M": 5, "12M": -1 })).toEqual({
      "6M": 2,
    });
    expect(cleanStock(["6M"], { "6M": 1.5 })).toEqual({});
  });

  it("resume para o painel", () => {
    expect(stockSummary(["6M"], { "6M": 0 })).toBe("Esgotada");
    expect(stockSummary(["6M", "9M"], { "6M": 2, "9M": 3 })).toBe("5 un.");
    expect(stockSummary(["6M"], { "6M": null })).toBe("Sob demanda");
    expect(stockSummary(["6M", "9M"], { "6M": 2, "9M": null })).toBe("2 un. + sob demanda");
  });
});
