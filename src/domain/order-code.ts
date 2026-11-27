/**
 * Código curto do pedido, fácil de ler em voz alta e de achar no extrato do Pix.
 * Sem caracteres ambíguos (0/O, 1/I/L). Ex.: "BZ7K4Q".
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function generateOrderCode(randomBytes: (size: number) => Uint8Array, length = 4): string {
  const bytes = randomBytes(length);
  let code = "BZ";
  for (const byte of bytes) code += ALPHABET[byte % ALPHABET.length];
  return code;
}

/**
 * Token da URL pública do pedido (/pedido/<token>). Longo e aleatório para que
 * ninguém consiga adivinhar o pedido (e o telefone) de outra cliente.
 */
export function generatePublicToken(randomBytes: (size: number) => Uint8Array): string {
  return Buffer.from(randomBytes(18)).toString("base64url");
}
