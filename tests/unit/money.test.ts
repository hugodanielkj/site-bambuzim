import { describe, expect, it } from "vitest";
import { centsToInput, formatBRL, parseBRL } from "@/domain/money";

describe("parseBRL", () => {
  it.each([
    ["89,90", 8990],
    ["89.90", 8990],
    ["89", 8900],
    ["R$ 129,00", 12900],
    ["1.299,00", 129900],
    ["1.299", 129900],
    ["0,5", 50],
  ])("%s → %i centavos", (input, cents) => {
    expect(parseBRL(input)).toBe(cents);
  });

  it.each(["", "abc", "0", "-10", "10,999", "1,2,3"])("rejeita %j", (input) => {
    expect(parseBRL(input)).toBeNull();
  });
});

describe("formatBRL", () => {
  it("formata em reais com espaço comum", () => {
    expect(formatBRL(8990)).toBe("R$ 89,90");
    expect(formatBRL(129900)).toBe("R$ 1.299,00");
  });

  it("centsToInput é o inverso de parseBRL", () => {
    expect(parseBRL(centsToInput(4550))).toBe(4550);
  });
});
