import { describe, expect, it } from "vitest";
import { formatBrPhone, normalizeBrPhone } from "@/domain/phone";

describe("normalizeBrPhone", () => {
  it.each([
    ["(11) 98765-4321", "5511987654321"],
    ["11987654321", "5511987654321"],
    ["+55 11 98765-4321", "5511987654321"],
    ["011 98765-4321", "5511987654321"],
    ["(21) 3456-7890", "552134567890"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeBrPhone(input)).toBe(expected);
  });

  it.each(["", "12345", "+1 305 555 0100", "abc", "(11) 8765-43210", "(01) 98765-4321"])(
    "rejeita %j",
    (input) => {
      expect(normalizeBrPhone(input)).toBeNull();
    },
  );
});

describe("formatBrPhone", () => {
  it("formata celular e fixo", () => {
    expect(formatBrPhone("5511987654321")).toBe("(11) 98765-4321");
    expect(formatBrPhone("552134567890")).toBe("(21) 3456-7890");
  });
});
