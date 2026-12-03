/**
 * Chave Pix: identifica o tipo e normaliza para o formato que vai no BR Code.
 *
 * Os bancos rejeitam o código se a chave não estiver exatamente no formato do DICT:
 *   CPF/CNPJ → só números · celular → +55DDDNÚMERO · e-mail → minúsculo
 *   aleatória → UUID minúsculo com hífens
 * Aqui aceitamos as formas "humanas" (com pontos, traços, parênteses) e convertemos.
 */

export type PixKeyKind = "cpf" | "cnpj" | "celular" | "email" | "aleatoria";

export type PixKey = { kind: PixKeyKind; key: string };

export const PIX_KEY_KIND_LABEL: Record<PixKeyKind, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  celular: "Celular",
  email: "E-mail",
  aleatoria: "Chave aleatória",
};

function cpfIsValid(cpf: string): boolean {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const d = cpf.split("").map(Number);
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += d[i]! * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return check(9) === d[9] && check(10) === d[10];
}

function cnpjIsValid(cnpj: string): boolean {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const d = cnpj.split("").map(Number);
  const check = (len: number) => {
    const weights =
      len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + w * d[i]!, 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === d[12] && check(13) === d[13];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Celular brasileiro: DDD (11–99) + 9 + 8 dígitos. */
const MOBILE = /^[1-9][1-9]9\d{8}$/;

/** Retorna a chave normalizada, ou null se o formato não for reconhecido. */
export function normalizePixKey(raw: string): PixKey | null {
  const input = raw.trim().replace(/^["']|["']$/g, "");
  if (!input) return null;

  if (input.includes("@")) {
    const email = input.toLowerCase();
    return EMAIL.test(email) && email.length <= 77 ? { kind: "email", key: email } : null;
  }

  if (UUID.test(input)) return { kind: "aleatoria", key: input.toLowerCase() };

  // Celular escrito com código do país: +55 (31) 99999-9999
  if (input.startsWith("+")) {
    const digits = input.replace(/\D/g, "");
    return /^55/.test(digits) && MOBILE.test(digits.slice(2))
      ? { kind: "celular", key: `+${digits}` }
      : null;
  }

  // Só sobram formatos numéricos: aceita pontuação humana (., -, /, parênteses, espaços).
  if (!/^[\d.\-/()\s]+$/.test(input)) return null;
  const digits = input.replace(/\D/g, "");

  if (digits.length === 14) return cnpjIsValid(digits) ? { kind: "cnpj", key: digits } : null;
  if (digits.length === 11) {
    // CPF e celular têm 11 dígitos: o dígito verificador do CPF desempata.
    if (cpfIsValid(digits)) return { kind: "cpf", key: digits };
    if (MOBILE.test(digits)) return { kind: "celular", key: `+55${digits}` };
    return null;
  }
  if (digits.length === 13 && digits.startsWith("55") && MOBILE.test(digits.slice(2))) {
    return { kind: "celular", key: `+${digits}` };
  }
  return null;
}

/** Versão mascarada para exibir no painel (nunca mostrar a chave inteira). */
export function maskPixKey({ kind, key }: PixKey): string {
  switch (kind) {
    case "cpf":
      return `•••.${key.slice(3, 6)}.•••-${key.slice(9)}`;
    case "cnpj":
      return `${key.slice(0, 2)}.•••.•••/${key.slice(8, 12)}-••`;
    case "celular":
      return `+55 (${key.slice(3, 5)}) •••••-${key.slice(-4)}`;
    case "email": {
      const [user = "", domain = ""] = key.split("@");
      return `${user.slice(0, 2)}•••@${domain}`;
    }
    case "aleatoria":
      return `${key.slice(0, 4)}…${key.slice(-4)}`;
  }
}
