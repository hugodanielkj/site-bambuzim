import { describe, expect, it } from "vitest";
import { buildPixPayload, crc16, sanitizePixText } from "@/domain/pix";

describe("crc16", () => {
  it("bate com o vetor de teste do CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
});

describe("buildPixPayload", () => {
  const payload = buildPixPayload({
    key: "12345678000195",
    merchantName: "Bambuzim Baby",
    merchantCity: "São Paulo",
    amountCents: 18990,
    txid: "BZ7K4Q",
  });

  it("monta os campos EMV na ordem certa", () => {
    expect(payload.startsWith("000201")).toBe(true);
    expect(payload).toContain("0014br.gov.bcb.pix");
    expect(payload).toContain("011412345678000195");
    expect(payload).toContain("5303986");
    expect(payload).toContain("5406189.90");
    expect(payload).toContain("5802BR");
    expect(payload).toContain("5913BAMBUZIM BABY");
    expect(payload).toContain("6009SAO PAULO");
    expect(payload).toContain("62100506BZ7K4Q");
  });

  it("termina com um CRC válido sobre o próprio payload", () => {
    const body = payload.slice(0, -4);
    expect(body.endsWith("6304")).toBe(true);
    expect(payload.slice(-4)).toBe(crc16(body));
  });

  it("recusa valor zero e chave vazia", () => {
    const base = { key: "x", merchantName: "A", merchantCity: "B", amountCents: 100, txid: "T" };
    expect(() => buildPixPayload({ ...base, amountCents: 0 })).toThrow();
    expect(() => buildPixPayload({ ...base, key: " " })).toThrow();
  });
});

describe("sanitizePixText", () => {
  it("remove acentos, símbolos e limita o tamanho", () => {
    expect(sanitizePixText("Ribeirão Preto", 15)).toBe("RIBEIRAO PRETO");
    expect(sanitizePixText("Loja & Cia — Bebê", 10)).toBe("LOJA CIA B");
    expect(sanitizePixText("Ana & Bia", 4)).toBe("ANA");
  });
});
