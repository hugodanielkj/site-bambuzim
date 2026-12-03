import { describe, expect, it } from "vitest";
import { maskPixKey, normalizePixKey } from "@/domain/pix-key";

// Números de teste públicos (dígitos verificadores válidos), não pertencem a ninguém.
const CPF = "52998224725";
const CNPJ = "11222333000181";

describe("normalizePixKey", () => {
  it.each([
    [CPF, { kind: "cpf", key: CPF }],
    ["529.982.247-25", { kind: "cpf", key: CPF }],
    [CNPJ, { kind: "cnpj", key: CNPJ }],
    ["11.222.333/0001-81", { kind: "cnpj", key: CNPJ }],
    ["+55 (11) 98765-4321", { kind: "celular", key: "+5511987654321" }],
    ["5511987654321", { kind: "celular", key: "+5511987654321" }],
    ["Loja@Exemplo.com.br", { kind: "email", key: "loja@exemplo.com.br" }],
    [
      "123E4567-E12B-12D1-A456-426655440000",
      { kind: "aleatoria", key: "123e4567-e12b-12d1-a456-426655440000" },
    ],
    [`"${CPF}"`, { kind: "cpf", key: CPF }],
  ])("%s", (raw, expected) => {
    expect(normalizePixKey(raw)).toEqual(expected);
  });

  it("celular de 11 dígitos sem +55 (que não é CPF válido) ganha o +55", () => {
    const result = normalizePixKey("11987654321");
    expect(result).toEqual({ kind: "celular", key: "+5511987654321" });
  });

  it.each(["", "abc", "12345", "11111111111", "11222333000199", "+1 305 555 0100", "fulano@"])(
    "rejeita %j",
    (raw) => {
      expect(normalizePixKey(raw)).toBeNull();
    },
  );
});

describe("maskPixKey", () => {
  it("nunca mostra a chave inteira", () => {
    expect(maskPixKey({ kind: "cpf", key: CPF })).toBe("•••.982.•••-25");
    expect(maskPixKey({ kind: "celular", key: "+5511987654321" })).toBe("+55 (11) •••••-4321");
    expect(maskPixKey({ kind: "email", key: "loja@exemplo.com.br" })).toBe("lo•••@exemplo.com.br");
  });
});
